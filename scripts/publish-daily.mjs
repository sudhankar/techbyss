import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CATEGORY_SOURCES, MAX_POSTS_PER_DAY, MAX_AI_ATTEMPTS_PER_DAY, SOURCE_ROTATION_STEP } from './sources.mjs';
import { discoverSourcesForCategory } from './lib/source-reader.mjs';
import { generateArticle } from './lib/gemini.mjs';
import { indiaDate, makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle } from './lib/validation.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function loadLocalEnv() {
  try {
    const raw = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const split = trimmed.indexOf('=');
      if (split < 1) continue;
      const key = trimmed.slice(0, split).trim();
      let value = trimmed.slice(split + 1).trim();
      if ((value.startsWith('\"') && value.endsWith('\"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
      if (!process.env[key]) process.env[key] = value;
    }
  } catch { /* GitHub Actions Secret is used when no local .env exists. */ }
}
await loadLocalEnv();
const CONTENT_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
const apiKey = process.env.GEMINI_API_KEY;
const now = new Date();
const today = indiaDate(now);

async function readState() {
  try { return JSON.parse(await fs.readFile(STATE_FILE, 'utf8')); }
  catch { return { publishedSourceUrls: [], publishedTitleKeys: [], lastPublishedAt: null, lastRunDate: null, categoryCursor: 0, sourceCursors: {} }; }
}

async function fileExists(file) {
  try { await fs.access(file); return true; } catch { return false; }
}

async function main() {
  const state = await readState();
  if (state.lastRunDate === today) {
    console.log(`[skip] ${today} के लिए आज का ऑटोमेशन पहले ही चल चुका है।`);
    return;
  }
  if (!apiKey || apiKey.length < 10) throw new Error('GEMINI_API_KEY नहीं मिली। README में दिए GitHub Secret सेटअप की जाँच करें।');

  const categories = CATEGORY_SOURCES;
  const start = Number.isInteger(state.categoryCursor) ? state.categoryCursor % categories.length : 0;
  const ordered = [...categories.slice(start), ...categories.slice(0, start)];
  let attempts = 0;
  const usedCategories = new Set();
  const created = [];
  const titleKeys = new Set(state.publishedTitleKeys || []);
  const sourceUrls = new Set(state.publishedSourceUrls || []);
  const sourceCursors = state.sourceCursors && typeof state.sourceCursors === 'object' && !Array.isArray(state.sourceCursors)
    ? { ...state.sourceCursors }
    : {};

  for (const category of ordered) {
    if (created.length >= MAX_POSTS_PER_DAY || attempts >= MAX_AI_ATTEMPTS_PER_DAY) break;
    if (usedCategories.has(category.slug)) continue;
    console.log(`[category] ${category.title}: आधिकारिक HTML स्रोत खोज रहे हैं...`);
    const savedSourceCursor = Number.isInteger(sourceCursors[category.slug]) ? sourceCursors[category.slug] : 0;
    const sourceStartIndex = ((savedSourceCursor % category.sources.length) + category.sources.length) % category.sources.length;
    const sources = await discoverSourcesForCategory(category, [...sourceUrls], now, sourceStartIndex);
    // अगली बार इस category पर अगली publisher-window से शुरुआत करें।
    sourceCursors[category.slug] = (sourceStartIndex + SOURCE_ROTATION_STEP) % category.sources.length;
    if (!sources.length) {
      console.log(`[skip] ${category.slug}: robots/तारीख/स्रोत जाँच में कोई उपयुक्त नया लेख नहीं मिला।`);
      continue;
    }

    attempts += 1;
    try {
      const generated = normalizeKnownBrandNames(await generateArticle({ apiKey, category, sources, now }));
      const errors = validateGeneratedArticle(generated, {
        category,
        sources,
        publishedTitleKeys: [...titleKeys],
      });
      if (errors.length) {
        console.warn(`[reject] ${category.slug}: ${errors.join(' | ')}`);
        continue;
      }
      const selectedSources = [...new Set(generated.sourceIndexes)].map((index) => sources[index - 1]);
      if (!selectedSources.length) {
        console.warn(`[reject] ${category.slug}: कोई वैध source नहीं चुना गया।`);
        continue;
      }
      const slug = makeSlug(generated.slug);
      const directory = path.join(CONTENT_DIR, category.slug);
      await fs.mkdir(directory, { recursive: true });
      let finalSlug = slug;
      let suffix = 2;
      let destination = path.join(directory, `${finalSlug}.json`);
      while (await fileExists(destination)) {
        finalSlug = `${slug}-${suffix++}`;
        destination = path.join(directory, `${finalSlug}.json`);
      }
      const pubDate = now.toISOString();
      const paragraphs = [generated.intro, ...generated.sections.flatMap((section) => section.paragraphs || []), generated.conclusion];
      const wordCount = paragraphs.join(' ').split(/\s+/).filter(Boolean).length;
      const record = {
        title: generated.title.trim(),
        slug: finalSlug,
        description: generated.description.trim(),
        category: category.slug,
        pubDate,
        author: 'TechBySS Editorial Desk',
        readingTime: Math.max(4, Math.ceil(wordCount / 180)),
        tags: generated.tags.slice(0, 8),
        intro: generated.intro.trim(),
        keyPoints: generated.keyPoints.slice(0, 8),
        ...(Array.isArray(generated.steps) && generated.steps.length >= 2 ? { steps: generated.steps.slice(0, 8).map((step) => ({ title: String(step.title).trim(), description: String(step.description).trim() })) } : {}),
        sections: generated.sections.slice(0, 10).map((section) => ({
          heading: String(section.heading).trim(),
          paragraphs: section.paragraphs.slice(0, 4).map((p) => String(p).trim()),
          ...(Array.isArray(section.bullets) && section.bullets.length ? { bullets: section.bullets.slice(0, 8) } : {}),
          ...(section.note ? { note: String(section.note).trim() } : {}),
        })),
        faq: generated.faq.slice(0, 8),
        conclusion: generated.conclusion.trim(),
        sources: selectedSources.map((source) => ({
          title: source.title,
          publisher: source.publisher,
          url: source.url,
          publishedAt: source.publishedAt,
        })),
        visual: category.visual,
        editorialNote: 'यह लेख AI की सहायता से तैयार किया गया है। स्रोतों और स्वचालित गुणवत्ता जाँच के आधार पर प्रकाशित हुआ है; स्वतंत्र मानवीय तथ्य-जाँच का दावा नहीं किया जाता।',
      };
      await fs.writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
      created.push({ category: category.slug, title: record.title, file: path.relative(ROOT, destination) });
      usedCategories.add(category.slug);
      titleKeys.add(normalizeTitle(record.title));
      for (const source of selectedSources) sourceUrls.add(source.url);
      console.log(`[published-file] ${record.title} (${category.slug})`);
    } catch (error) {
      console.warn(`[generation-skip] ${category.slug}: ${error.message}`);
      if (/quota|rate.?limit|resource.?exhausted|billing|payment/i.test(error.message)) {
        console.warn('[stop] API quota/paid-plan संकेत मिला; भुगतान सक्रिय किए बिना ऑटोमेशन रोक दिया गया।');
        break;
      }
    }
  }

  state.publishedSourceUrls = [...sourceUrls].slice(-2000);
  state.sourceCursors = sourceCursors;
  state.publishedTitleKeys = [...titleKeys].slice(-2000);
  // यदि आज कोई लेख नहीं बना, तो उसी दिन manual re-run की अनुमति रहेगी।
  if (created.length > 0) state.lastRunDate = today;
  state.lastPublishedAt = created.length ? now.toISOString() : state.lastPublishedAt;
  state.categoryCursor = (start + Math.max(2, usedCategories.size + 1)) % categories.length;
  await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');

  console.log(`\nआज प्रकाशित किए गए लेख: ${created.length}/${MAX_POSTS_PER_DAY}`);
  for (const item of created) console.log(`- ${item.title} [${item.category}] -> ${item.file}`);
  if (created.length < MAX_POSTS_PER_DAY) console.log('गुणवत्ता/स्रोत उपलब्धता/Free quota के कारण लक्ष्य से कम लेख बने। यह जानबूझकर सुरक्षित व्यवहार है।');
}

main().catch((error) => {
  console.error(`[fatal] ${error.message}`);
  process.exitCode = 1;
});
