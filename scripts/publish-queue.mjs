import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { QUEUE_CATEGORIES, orderedQueueCandidates, validateQueuedArticle } from './lib/queue-policy.mjs';
import { countVisibleArticleWords, readingTimeForArticle } from './lib/article-metrics.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE_FILE = path.join(ROOT, 'src/content/queue/approved-articles.json');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
const MAX_PER_DAY = 2;
const MAX_PER_RUN = 1;

function indiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(date);
  const get = (k) => parts.find(p => p.type === k)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
async function readJson(file, fallback) { try { return JSON.parse(await fs.readFile(file,'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } }
async function writeJson(file, value) { await fs.mkdir(path.dirname(file), { recursive: true }); await fs.writeFile(file, `${JSON.stringify(value, null, 2)}\n`, 'utf8'); }
async function exists(file) { try { await fs.access(file); return true; } catch { return false; } }

async function main() {
  const now = new Date();
  const today = indiaDate(now);
  const state = await readJson(STATE_FILE, {});
  state.dailyStats ||= {};
  if (state.dailyStats.date !== today) state.dailyStats = { date: today, publishedCount: 0, publishedCategories: [], queuePublished: [] };
  const stats = state.dailyStats;
  if ((stats.publishedCount || 0) >= MAX_PER_DAY) { console.log(`[queue] आज की ${MAX_PER_DAY} पोस्ट की सीमा पूरी है।`); return; }

  const queue = await readJson(QUEUE_FILE, []);
  if (!Array.isArray(queue)) throw new Error('approved-articles.json में पोस्टों की सूची वैध नहीं है।');
  const cursor = Number.isInteger(state.categoryCursor) ? state.categoryCursor : 0;
  const categoryOrder = [...QUEUE_CATEGORIES.slice(cursor % QUEUE_CATEGORIES.length), ...QUEUE_CATEGORIES.slice(0, cursor % QUEUE_CATEGORIES.length)];
  const candidates = orderedQueueCandidates(queue, categoryOrder);
  if (!candidates.length) { console.log('[queue-empty] कोई स्वीकृत पोस्ट उपलब्ध नहीं; कमजोर/अधूरी पोस्ट प्रकाशित नहीं की गई।'); return; }

  let chosen = null;
  for (const candidate of candidates) {
    const { article, index } = candidate;
    const errors = validateQueuedArticle(article);
    const categoryDir = path.join(ARTICLES_DIR, article.category);
    const destination = path.join(categoryDir, `${article.slug || 'invalid-slug'}.json`);
    if (errors.length) {
      queue[index].queueStatus = 'rejected';
      queue[index].queueError = errors.join(' ');
      queue[index].queueRejectedAt = now.toISOString();
      console.warn(`[queue-skip-invalid] ${article.slug || `item-${index + 1}`}: ${errors.join(' | ')}`);
      await writeJson(path.join(path.dirname(QUEUE_FILE), `${article.slug}.json`), queue[index]);
      continue;
    }
    if (await exists(destination)) {
      queue[index].queueStatus = 'rejected';
      queue[index].queueError = 'इसी slug की पोस्ट पहले से प्रकाशित है।';
      queue[index].queueRejectedAt = now.toISOString();
      console.warn(`[queue-skip-duplicate] ${article.category}/${article.slug} पहले से मौजूद है।`);
      await writeJson(path.join(path.dirname(QUEUE_FILE), `${article.slug}.json`), queue[index]);
      continue;
    }
    chosen = { ...candidate, destination };
    break;
  }

  if (!chosen) {
    await writeJson(QUEUE_FILE, queue);
    console.log('[queue-empty-after-validation] सभी उपलब्ध queue पोस्ट जाँच में अस्वीकृत/डुप्लिकेट मिलीं; रन सफलतापूर्वक समाप्त।');
    return;
  }

  const { article, index, destination } = chosen;
  await fs.mkdir(path.dirname(destination), { recursive: true });
  const { queueStatus, editorialReview, queueError, queueRejectedAt, ...record } = article;
  record.pubDate = now.toISOString();
  record.author ||= 'TechBySS Editorial Desk';
  record.wordCount = countVisibleArticleWords(record);
  record.readingTime = readingTimeForArticle(record);
  record.tags ||= [];
  record.sources ||= [];
  record.editorialNote = `${record.editorialNote || ''} यह मूल, evergreen मार्गदर्शिका है; इसे किसी एक बाहरी लेख का अनुवाद या पुनर्लेखन बनाकर तैयार नहीं किया गया। ${editorialReview?.note || ''}`.trim();
  await writeJson(destination, record);
  queue.splice(index, 1);
  await writeJson(QUEUE_FILE, queue);
  await writeJson(path.join(path.dirname(QUEUE_FILE), `${article.slug}.json`), { ...article, queueStatus: 'published', publishedAt: now.toISOString() });

  stats.publishedCount = (stats.publishedCount || 0) + 1;
  stats.publishedCategories ||= [];
  stats.publishedCategories.push(article.category);
  stats.queuePublished ||= [];
  stats.queuePublished.push({ file: `${article.slug}.json`, slug: article.slug, category: article.category, publishedAt: now.toISOString() });
  state.categoryCursor = (QUEUE_CATEGORIES.indexOf(article.category) + 1) % QUEUE_CATEGORIES.length;
  state.lastPublishedAt = now.toISOString();
  state.lastRunDate = today;
  await writeJson(STATE_FILE, state);
  const remaining = queue.filter((item) => item?.queueStatus === 'approved').length;
  console.log(`[queue-published] ${article.title} [${article.category}]`);
  console.log(`[queue-remaining] ${remaining} स्वीकृत पोस्ट; आज ${stats.publishedCount}/${MAX_PER_DAY} प्रकाशित।`);
}

main().catch(error => { console.error(`[queue-fatal] ${error.message}`); process.exitCode = 1; });
