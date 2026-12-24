import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const QUEUE_FILE = path.join(ROOT, 'src/content/queue/approved-articles.json');
const ARTICLES_DIR = path.join(ROOT, 'src/content/articles');
const STATE_FILE = path.join(ROOT, 'src/data/publishing-state.json');
const MAX_PER_DAY = 2;
const MAX_PER_RUN = 1;
const CATEGORIES = ['mobile-apps','mobile-tips','pc-tips','technology','cyber-security','gadgets','internet-digital-services','ai-technology'];

function indiaDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Kolkata', year:'numeric', month:'2-digit', day:'2-digit' }).formatToParts(date);
  const get = (k) => parts.find(p => p.type === k)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
async function readJson(file, fallback) { try { return JSON.parse(await fs.readFile(file,'utf8')); } catch (e) { if (e.code === 'ENOENT') return fallback; throw e; } }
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
  const ready = queue
    .map((article, index) => ({ index, name: `${article?.slug || `queue-item-${index + 1}`}.json`, article }))
    .filter((item) => item.article?.queueStatus === 'approved' && CATEGORIES.includes(item.article.category));
  if (!ready.length) { console.log('[queue-empty] कोई स्वीकृत और तैयार पोस्ट कतार में नहीं है; कोई कमजोर/अधूरी पोस्ट प्रकाशित नहीं की गई।'); return; }

  const cursor = Number.isInteger(state.categoryCursor) ? state.categoryCursor : 0;
  const categoryOrder = [...CATEGORIES.slice(cursor % CATEGORIES.length), ...CATEGORIES.slice(0, cursor % CATEGORIES.length)];
  const chosen = categoryOrder.map(cat => ready.find(x => x.article.category === cat)).find(Boolean);
  if (!chosen) { console.log('[queue-empty] श्रेणी-रोटेशन के अनुसार कोई पोस्ट उपलब्ध नहीं।'); return; }

  const { article, index, name } = chosen;
  const requiredText = ['title','description','intro','conclusion'];
  for (const key of requiredText) if (typeof article[key] !== 'string' || article[key].trim().length < 40) throw new Error(`${name}: ${key} अधूरा है; पोस्ट रोक दी गई।`);
  if (!Array.isArray(article.keyPoints) || article.keyPoints.length < 4 || !Array.isArray(article.sections) || article.sections.length < 4 || article.sections.some(section => !section.heading || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 || section.paragraphs.some(p => typeof p !== 'string' || p.trim().length < 100)) || !Array.isArray(article.faq) || article.faq.length < 3 || !Array.isArray(article.tags) || article.tags.length < 3 || !Array.isArray(article.sources)) throw new Error(`${name}: संरचना/गुणवत्ता जाँच विफल; पोस्ट प्रकाशित नहीं हुई।`);
  const slug = String(article.slug || '').trim();
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 4) throw new Error(`गलत slug: ${name}`);
  const categoryDir = path.join(ARTICLES_DIR, article.category);
  await fs.mkdir(categoryDir, { recursive: true });
  const destination = path.join(categoryDir, `${slug}.json`);
  if (await exists(destination)) throw new Error(`डुप्लिकेट रोक: ${article.category}/${slug} पहले से मौजूद है।`);

  const { queueStatus, editorialReview, ...record } = article;
  record.pubDate = now.toISOString();
  record.author ||= 'TechBySS Editorial Desk';
  record.readingTime ||= 5;
  record.tags ||= [];
  record.sources ||= [];
  record.editorialNote = `${record.editorialNote || ''} यह मूल, evergreen मार्गदर्शिका है; इसे किसी एक बाहरी लेख का अनुवाद या पुनर्लेखन बनाकर तैयार नहीं किया गया। ${editorialReview?.note || ''}`.trim();
  await fs.writeFile(destination, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  queue.splice(index, 1);
  await fs.writeFile(QUEUE_FILE, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');

  stats.publishedCount = (stats.publishedCount || 0) + 1;
  stats.publishedCategories ||= [];
  stats.publishedCategories.push(article.category);
  stats.queuePublished ||= [];
  stats.queuePublished.push({ file: name, slug, category: article.category, publishedAt: now.toISOString() });
  state.categoryCursor = (CATEGORIES.indexOf(article.category) + 1) % CATEGORIES.length;
  state.lastPublishedAt = now.toISOString();
  state.lastRunDate = today;
  await fs.writeFile(STATE_FILE, `${JSON.stringify(state, null, 2)}\n`, 'utf8');
  console.log(`[queue-published] ${article.title} [${article.category}]`);
  console.log(`[queue-remaining] ${ready.length - 1} स्वीकृत पोस्ट; आज ${stats.publishedCount}/${MAX_PER_DAY} प्रकाशित।`);
}

main().catch(error => { console.error(`[queue-error] ${error.message}`); process.exitCode = 1; });
