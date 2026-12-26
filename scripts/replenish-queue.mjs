import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_SOURCES } from './sources.mjs';
import { discoverSourcesForCategory } from './lib/source-reader.mjs';
import { generateArticle, DEFAULT_GEMINI_FALLBACK_MODEL, DEFAULT_GEMINI_MODEL } from './lib/gemini.mjs';
import { makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle, indiaDate } from './lib/validation.mjs';
import { refillBudgetForDate, advanceQueueSourceCursor } from './lib/queue-policy.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE_DIR = path.join(ROOT, 'src/content/queue');
const QUEUE_FILE = path.join(QUEUE_DIR, 'approved-articles.json');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
// Queue stock is deliberately NOT a generation gate: keep replenishing while posts publish.
const MAX_GENERATIONS_PER_DAY = 2;
const MAX_GENERATIONS_PER_RUN = 1;
const MAX_ATTEMPTS_PER_RUN = 2;
const MAX_SCAN_MS = 12 * 60 * 1000;
const apiKey = process.env.GEMINI_API_KEY;
const primaryModel = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
const fallbackModel = process.env.GEMINI_FALLBACK_MODEL || DEFAULT_GEMINI_FALLBACK_MODEL;

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, 'utf8')); }
  catch (error) { if (error.code === 'ENOENT') return fallback; throw error; }
}
async function readQueue() {
  const queue = await readJson(QUEUE_FILE, []);
  if (!Array.isArray(queue)) throw new Error('approved-articles.json में पोस्टों की सूची वैध नहीं है।');
  return queue;
}
async function collectTitles() {
  const keys = new Set();
  for (const item of await readQueue()) if (item?.title) keys.add(normalizeTitle(item.title));
  for (const category of CATEGORY_SOURCES) {
    let names = [];
    try { names = (await fs.readdir(path.join(ARTICLES_DIR, category.slug))).filter((name) => name.endsWith('.json')); }
    catch (error) { if (error.code !== 'ENOENT') throw error; }
    for (const name of names) {
      const item = await readJson(path.join(ARTICLES_DIR, category.slug, name), null);
      if (item?.title) keys.add(normalizeTitle(item.title));
    }
  }
  return keys;
}
async function countQueueByCategory() {
  const counts = Object.fromEntries(CATEGORY_SOURCES.map((item) => [item.slug, 0]));
  for (const item of await readQueue()) {
    if (item?.queueStatus === 'approved' && counts[item.category] !== undefined) counts[item.category] += 1;
  }
  return counts;
}
async function main() {
  if (!apiKey || apiKey.length < 10) {
    console.log('[refill-skip] GEMINI_API_KEY उपलब्ध नहीं; पहले से तैयार पोस्टें फिर भी प्रकाशित की जा सकती हैं।');
    return;
  }
  const counts = await countQueueByCategory();
  const stock = Object.values(counts).reduce((sum, value) => sum + value, 0);
  const state = await readJson(STATE_FILE, {});
  const today = indiaDate();
  const refillBudget = refillBudgetForDate(state, today, MAX_GENERATIONS_PER_DAY);
  console.log(`[refill] स्वीकृत queue stock ${stock}; आज Gemini से ${refillBudget.generatedCount}/${MAX_GENERATIONS_PER_DAY} नई पोस्ट जुड़ीं।`);
  if (refillBudget.remaining <= 0) {
    console.log('[refill-daily-limit] आज की Free Gemini generation योजना पूरी; अगली India-date में फिर कोशिश होगी।');
    return;
  }

  const usedUrls = new Set([...(state.publishedSourceUrls || []), ...(state.queueSourceUrls || [])]);
  const titles = await collectTitles();
  const categories = [...CATEGORY_SOURCES].sort((a, b) => counts[a.slug] - counts[b.slug]);
  const cursor = Number.isInteger(state.queueCategoryCursor) ? state.queueCategoryCursor % categories.length : 0;
  const orderedCategories = [...categories.slice(cursor), ...categories.slice(0, cursor)];
  const scanStarted = Date.now();
  let generated = 0;
  let attempts = 0;
  let lastCategoryIndex = cursor;
  for (let categoryIndex = 0; categoryIndex < orderedCategories.length; categoryIndex += 1) {
    if (Date.now() - scanStarted > MAX_SCAN_MS) { console.warn('[refill-scan-limit] 12 मिनट का source scan budget पूरा; अगली scheduled run आगे बढ़ेगी।'); break; }
    const category = orderedCategories[categoryIndex];
    lastCategoryIndex = (cursor + categoryIndex + 1) % categories.length;
    if (generated >= Math.min(MAX_GENERATIONS_PER_RUN, refillBudget.remaining) || attempts >= MAX_ATTEMPTS_PER_RUN) break;
    console.log(`[refill-category] ${category.slug}: queue में ${counts[category.slug]} पोस्ट।`);
    const sourceStart = Number(state.queueSourceCursors?.[category.slug] || 0);
    let sources = await discoverSourcesForCategory(category, [...usedUrls], new Date(), sourceStart);
    // Advance even when Gemini later rejects a draft or returns broken JSON; the next scheduled retry should inspect another publisher window.
    advanceQueueSourceCursor(state, category.slug, category.sources.length);
    await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
    const sourcePublishers = new Set(sources.map((source) => String(source?.publisher || '').trim().toLocaleLowerCase('en-US')).filter(Boolean));
    const appGuideMode = sources.some((source) => source?.contentMode === 'app-guide');
    if (!sources.length || (!appGuideMode && (sources.length < 2 || sourcePublishers.size < 2))) {
      console.log(`[refill-no-source] ${category.slug}: ${appGuideMode ? 'आधिकारिक help source' : 'दो अलग प्रकाशकों के उपयुक्त स्रोत'} नहीं मिले; Gemini प्रयास बचाया गया।`);
      continue;
    }

    const models = [primaryModel, fallbackModel].filter((value, index, all) => value && all.indexOf(value) === index);
    const qualityFeedback = [];
    for (const model of models) {
      if (attempts >= MAX_ATTEMPTS_PER_RUN) break;
      attempts += 1;
      try {
        let draft = normalizeKnownBrandNames(await generateArticle({ apiKey, category, sources, now: new Date(), model, qualityFeedback }));
        const errors = validateGeneratedArticle(draft, { category, sources, publishedTitleKeys: [...titles] });
        if (errors.length) {
          console.warn(`[refill-reject] ${category.slug}/${model}: ${errors.join(' | ')}`);
          if (draft?.publishable === false) break;
          qualityFeedback.push(...errors);
          continue;
        }
        draft.slug = makeSlug(draft.slug);
        const queue = await readQueue();
        if (queue.some((item) => item.slug === draft.slug)) { console.warn(`[refill-duplicate] ${draft.slug} पहले से queue में है।`); break; }
        const selectedSources = [...new Set(draft.sourceIndexes)].map((index) => sources[index - 1]);
        draft.sources = selectedSources.map((source) => ({ title: source.title, publisher: source.publisher, url: source.url, publishedAt: source.publishedAt }));
        delete draft.sourceIndexes;
        delete draft.publishable;
        delete draft.reason;
        draft.category = category.slug;
        draft.queueStatus = 'approved';
        draft.pubDate = new Date().toISOString();
        draft.author = 'TechBySS Editorial Desk';
        draft.readingTime = Math.max(4, Math.ceil((draft.intro.length + draft.sections.reduce((sum, section) => sum + section.paragraphs.join(' ').length, 0)) / 1100));
        draft.editorialReview = {
          reviewedBy: 'Automated source and quality checks',
          note: 'मसौदा आधिकारिक/अनुमत स्रोतों के आधार पर स्वतंत्र हिंदी लेखन से तैयार हुआ। संरचना, स्रोत-संदर्भ और लंबे verbatim overlap की स्वचालित जाँच पास हुई। यह मानव संपादकीय या कानूनी समीक्षा का दावा नहीं है; संदिग्ध/अपर्याप्त मसौदे स्वतः अस्वीकृत होते हैं।',
        };
        draft.editorialNote = 'स्वतंत्र हिंदी व्याख्यात्मक लेख; स्रोतों से तथ्य लिए गए हैं, भाषा/अनुच्छेद/शीर्षक का अनुवाद या पुनर्लेखन नहीं।';
        await fs.mkdir(QUEUE_DIR, { recursive: true });
        queue.push(draft);
        await fs.writeFile(QUEUE_FILE, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');
        selectedSources.forEach((source) => usedUrls.add(source.url));
        state.queueSourceUrls = [...usedUrls].slice(-2000);
        state.queueCategoryCursor = lastCategoryIndex;
        state.queueRefillStats = { date: today, generatedCount: refillBudget.generatedCount + generated + 1 };
        state.queueRefill = { date: today, lastGeneratedAt: new Date().toISOString(), lastCategory: category.slug, lastTitle: draft.title, attempts };
        await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
        console.log(`[refill-approved] ${draft.title} [${category.slug}]`);
        generated += 1;
        break;
      } catch (error) {
        console.warn(`[refill-error] ${category.slug}/${model}: ${error.message}`);
        if (!error.retryable && !error.quotaBlocked) break;
        if (error.quotaBlocked) { console.warn('[refill-quota] Gemini free quota/access सीमा; paid billing नहीं की जाएगी।'); return; }
      }
    }
  }
  state.queueCategoryCursor = lastCategoryIndex;
  await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  console.log(`[refill-done] इस run में ${generated} नई approved पोस्ट; आज कुल ${refillBudget.generatedCount + generated}/${MAX_GENERATIONS_PER_DAY}; Gemini प्रयास ${attempts}/${MAX_ATTEMPTS_PER_RUN}।`);
}
main().catch((error) => { console.error(`[refill-fatal] ${error.message}`); process.exitCode = 1; });
