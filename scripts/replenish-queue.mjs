import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_SOURCES } from './sources.mjs';
import { discoverSourcesForCategory } from './lib/source-reader.mjs';
import { generateArticle, DEFAULT_GEMINI_FALLBACK_MODEL, DEFAULT_GEMINI_MODEL } from './lib/gemini.mjs';
import { makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle, indiaDate } from './lib/validation.mjs';
import { refillBudgetForDate } from './lib/queue-policy.mjs';
import { countVisibleArticleWords, readingTimeForArticle } from './lib/article-metrics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE_DIR = path.join(ROOT, 'src/content/queue');
const QUEUE_FILE = path.join(QUEUE_DIR, 'approved-articles.json');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
// Queue stock is deliberately NOT a generation gate: keep replenishing while posts publish.
const MAX_GENERATIONS_PER_DAY = 2;
const MAX_GENERATIONS_PER_RUN = 1;
const MAX_ATTEMPTS_PER_RUN = 3;
const MAX_ATTEMPTS_PER_DAY = 9;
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
  for (const item of await readQueue()) if (item?.queueStatus === 'approved' && item?.title) keys.add(normalizeTitle(item.title));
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
  const refillBudget = refillBudgetForDate(state, today, MAX_GENERATIONS_PER_DAY, MAX_ATTEMPTS_PER_DAY);
  console.log(`[refill] स्वीकृत queue stock ${stock}; आज Gemini से ${refillBudget.generatedCount}/${MAX_GENERATIONS_PER_DAY} नई पोस्ट; API प्रयास ${refillBudget.attemptCount}/${MAX_ATTEMPTS_PER_DAY}।`);
  if (refillBudget.remaining <= 0) {
    console.log('[refill-daily-limit] आज की Free Gemini generation योजना पूरी; अगली India-date में फिर कोशिश होगी।');
    return;
  }
  if (refillBudget.remainingAttempts <= 0) {
    console.log('[refill-attempt-limit] आज के Free Gemini API प्रयास पूरे; paid billing नहीं होगी।');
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
  const blockedModels = new Set();
  let lastCategoryIndex = cursor;
  for (let categoryIndex = 0; categoryIndex < orderedCategories.length; categoryIndex += 1) {
    if (Date.now() - scanStarted > MAX_SCAN_MS) { console.warn('[refill-scan-limit] 12 मिनट का source scan budget पूरा; अगली scheduled run आगे बढ़ेगी।'); break; }
    const category = orderedCategories[categoryIndex];
    lastCategoryIndex = (cursor + categoryIndex + 1) % categories.length;
    if (generated >= Math.min(MAX_GENERATIONS_PER_RUN, refillBudget.remaining) || attempts >= Math.min(MAX_ATTEMPTS_PER_RUN, refillBudget.remainingAttempts)) break;
    console.log(`[refill-category] ${category.slug}: queue में ${counts[category.slug]} पोस्ट।`);
    let sources = await discoverSourcesForCategory(category, [...usedUrls], new Date(), Number(state.queueSourceCursors?.[category.slug] || 0));
    if (!sources.length) { console.log(`[refill-no-source] ${category.slug}: अनुमति/प्रासंगिकता/तारीख जाँच में उपयुक्त स्रोत नहीं मिला।`); continue; }

    const models = [primaryModel, fallbackModel].filter((value, index, all) => value && all.indexOf(value) === index && !blockedModels.has(value));
    if (!models.length) { console.warn('[refill-models-blocked] इस run में सभी configured Gemini models की quota सीमा मिल चुकी है।'); break; }
    let qualityFeedback = [];
    for (const model of models) {
      if (attempts >= Math.min(MAX_ATTEMPTS_PER_RUN, refillBudget.remainingAttempts)) break;
      attempts += 1;
      state.queueRefillStats = { date: today, generatedCount: refillBudget.generatedCount + generated, attemptCount: refillBudget.attemptCount + attempts };
      await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
      console.log(`[refill-model-attempt] ${category.slug}: ${model} (${attempts}/${Math.min(MAX_ATTEMPTS_PER_RUN, refillBudget.remainingAttempts)} this run)`);
      try {
        let draft = normalizeKnownBrandNames(await generateArticle({ apiKey, category, sources, now: new Date(), model, qualityFeedback }));
        const errors = validateGeneratedArticle(draft, { category, sources, publishedTitleKeys: [...titles] });
        if (errors.length) {
          console.warn(`[refill-reject] ${category.slug}/${model}: ${errors.join(' | ')}`);
          if (draft?.publishable === false) break;
          qualityFeedback = errors;
          continue;
        }
        draft.slug = makeSlug(draft.slug);
        const queue = await readQueue();
        if (queue.some((item) => item.slug === draft.slug)) { console.warn(`[refill-duplicate] ${draft.slug} पहले से queue में है।`); break; }
        const selectedSources = [...new Set(draft.sourceIndexes)].map((index) => sources[index - 1]);
        const appGuideSource = selectedSources.find((source) => source?.contentMode === 'app-guide');
        draft.sources = selectedSources.map((source) => ({ title: source.title, publisher: source.publisher, url: source.url, publishedAt: source.publishedAt }));
        if (appGuideSource) {
          draft.contentType = 'app-guide';
          draft.appName = appGuideSource.appName;
          draft.appStoreUrl = appGuideSource.appStoreUrl;
        }
        delete draft.sourceIndexes;
        delete draft.publishable;
        delete draft.reason;
        draft.category = category.slug;
        draft.queueStatus = 'approved';
        draft.pubDate = new Date().toISOString();
        draft.author = 'TechBySS Editorial Desk';
        draft.readingTime = readingTimeForArticle(draft);
        draft.wordCount = countVisibleArticleWords(draft);
        draft.qualityGateVersion = 2;
        draft.editorialReview = {
          reviewedBy: 'Automated source and quality checks',
          note: 'मसौदा आधिकारिक/अनुमत स्रोतों के आधार पर स्वतंत्र हिंदी लेखन से तैयार हुआ। संरचना, स्रोत-संदर्भ और लंबे verbatim overlap की स्वचालित जाँच पास हुई। यह मानव संपादकीय या कानूनी समीक्षा का दावा नहीं है; संदिग्ध/अपर्याप्त मसौदे स्वतः अस्वीकृत होते हैं।',
        };
        draft.editorialNote = 'स्वतंत्र हिंदी व्याख्यात्मक लेख; स्रोतों से तथ्य लिए गए हैं, भाषा/अनुच्छेद/शीर्षक का अनुवाद या पुनर्लेखन नहीं।';
        await fs.mkdir(QUEUE_DIR, { recursive: true });
        queue.push(draft);
        await fs.writeFile(QUEUE_FILE, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');
        await fs.writeFile(path.join(QUEUE_DIR, `${draft.slug}.json`), `${JSON.stringify(draft, null, 2)}\n`, 'utf8');
        selectedSources.forEach((source) => usedUrls.add(source.url));
        state.queueSourceUrls = [...usedUrls].slice(-2000);
        state.queueSourceCursors ||= {};
        state.queueSourceCursors[category.slug] = (Number(state.queueSourceCursors[category.slug] || 0) + 1) % Math.max(1, category.sources.length);
        state.queueCategoryCursor = lastCategoryIndex;
        state.queueRefillStats = { date: today, generatedCount: refillBudget.generatedCount + generated + 1, attemptCount: refillBudget.attemptCount + attempts };
        state.queueRefill = { date: today, lastGeneratedAt: new Date().toISOString(), lastCategory: category.slug, lastTitle: draft.title, attempts };
        await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
        console.log(`[refill-approved] ${draft.title} [${category.slug}]`);
        generated += 1;
        break;
      } catch (error) {
        console.warn(`[refill-error] ${category.slug}/${model}: ${error.message}`);
        qualityFeedback = [`पिछले मॉडल का उत्तर उपयोग नहीं किया जा सका: ${String(error.message).slice(0, 420)}। अब स्वतंत्र JSON मसौदा दें और उत्तर को वैध JSON object के रूप में पूरा करें।`];
        if (error.modelQuotaBlocked) {
          blockedModels.add(model);
          console.warn(`[refill-model-quota] ${model} की अलग quota/rate सीमा मिली; paid billing के बिना fallback model/अगली category आजमाई जाएगी।`);
          continue;
        }
        if (error.quotaBlocked) { console.warn('[refill-project-access] Gemini API key/project access समस्या; paid billing नहीं की जाएगी।'); return; }
        if (!error.retryable) break;
      }
    }
  }
  state.queueCategoryCursor = lastCategoryIndex;
  state.queueRefillStats = { date: today, generatedCount: refillBudget.generatedCount + generated, attemptCount: refillBudget.attemptCount + attempts };
  await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  console.log(`[refill-done] इस run में ${generated} नई approved पोस्ट; आज कुल ${refillBudget.generatedCount + generated}/${MAX_GENERATIONS_PER_DAY}; API प्रयास ${refillBudget.attemptCount + attempts}/${MAX_ATTEMPTS_PER_DAY}।`);
}
main().catch((error) => { console.error(`[refill-fatal] ${error.message}`); process.exitCode = 1; });
