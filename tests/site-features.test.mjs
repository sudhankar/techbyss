import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { validateQueuedArticle } from '../scripts/lib/queue-policy.mjs';

const read = (path) => readFile(new URL(path, import.meta.url), 'utf8');

test('Adsterra is centrally enabled only for the requested article placements', async () => {
  const config = await read('../src/config/ads.ts');
  assert.match(config, /enabled:\s*true/);
  assert.match(config, /provider:\s*'adsterra'/);
  assert.match(config, /articleTop:\s*'banner'/);
  assert.match(config, /articleBottom:\s*'native'/);
  assert.match(config, /articleMiddle:\s*null/);
  assert.match(config, /sidebar:\s*null/);
  assert.match(config, /footer:\s*null/);
});

test('responsive Adsterra IDs and exact banner sizes are configured centrally', async () => {
  const config = await read('../src/config/ads.ts');
  const component = await read('../src/components/AdSlot.astro');
  assert.match(config, /47f419bd00d4d9e5f902c86a64983e62/);
  assert.match(config, /fda17c0dc1f66136a79b88eb517ecb84/);
  assert.match(config, /width:\s*320/);
  assert.match(config, /height:\s*50/);
  assert.match(config, /width:\s*728/);
  assert.match(config, /height:\s*90/);
  assert.match(config, /e115aaed31730008e87fffd38c5e3469/);
  assert.match(component, /ADS\.banner\.desktop/);
  assert.match(component, /ADS\.banner\.mobile/);
  assert.match(component, /ADS\.native\.src/);
  assert.match(component, /data-cfasync="false"/);
});

test('the shared article template automatically includes both ad placements and two share areas', async () => {
  const article = await read('../src/pages/[category]/[slug].astro');
  assert.match(article, /<AdSlot slot="articleTop"\s*\/>/);
  assert.match(article, /<AdSlot slot="articleBottom"\s*\/>/);
  assert.equal((article.match(/<ShareButtons\b/g) ?? []).length, 2);
  assert.match(article, /title=\{data\.title\} url=\{canonical\}/);
});

test('social sharing supports WhatsApp, Facebook, Telegram, X and copy-link fallback', async () => {
  const share = await read('../src/components/ShareButtons.astro');
  for (const fragment of [
    'https://wa.me/',
    'https://www.facebook.com/sharer/sharer.php',
    'https://t.me/share/url',
    'https://twitter.com/intent/tweet',
    'data-copy-url={url}',
    'navigator.clipboard?.writeText',
    "document.execCommand('copy')",
  ]) assert.ok(share.includes(fragment), `Missing share feature: ${fragment}`);
});


test('mobile app guide articles show an official Google Play listing link', async () => {
  const article = await read('../src/pages/[category]/[slug].astro');
  const schema = await read('../src/content.config.ts');
  assert.match(article, /data\.contentType === 'app-guide'/);
  assert.match(article, /data\.appStoreUrl/);
  assert.match(article, /\{data\.appName\} को Google Play Store पर देखें/);
  assert.match(schema, /appStoreUrl: z\.string\(\)\.url\(\)\.optional\(\)/);
});

test('daily publishing consumes the pre-approved queue without requiring Gemini', async () => {
  const workflow = await read('../.github/workflows/daily-content.yml');
  const publisher = await read('../scripts/publish-queue.mjs');
  assert.match(workflow, /npm run publish:queue/);
  assert.match(workflow, /npm run replenish:queue/);
  assert.match(workflow, /GEMINI_API_KEY: \$\{\{ secrets\.GEMINI_API_KEY \}\}/);
  assert.doesNotMatch(publisher, /GEMINI_API_KEY|GEMINI_MODEL|GOOGLE_API_KEY|BILLING|PAID_TIER/);
  assert.match(publisher, /queueStatus === 'approved'/);
  assert.match(publisher, /MAX_PER_DAY = 2/);
  assert.match(publisher, /MAX_PER_RUN = 1/);
});

test('queue replenishment is a separate best-effort step and publishes only validated drafts', async () => {
  const workflow = await read('../.github/workflows/daily-content.yml');
  const refill = await read('../scripts/replenish-queue.mjs');
  assert.match(workflow, /continue-on-error: true/);
  assert.match(refill, /MAX_GENERATIONS_PER_DAY = 2/);
  assert.match(refill, /MAX_ATTEMPTS_PER_DAY = 9/);
  assert.match(refill, /MAX_ATTEMPTS_PER_RUN = 3/);
  assert.match(refill, /MAX_ATTEMPTS_PER_DAY = 9/);
  assert.match(refill, /attemptCount: refillBudget\.attemptCount \+ attempts/);
  assert.match(refill, /modelQuotaBlocked/);
  assert.match(refill, /QUEUE_DIR, `\$\{draft\.slug\}\.json`/);
  assert.doesNotMatch(refill, /TARGET_STOCK|स्टॉक पर्याप्त है/);
  assert.match(refill, /refillBudgetForDate/);
  assert.match(refill, /validateGeneratedArticle/);
  assert.match(refill, /qualityFeedback/);
  assert.match(refill, /model, qualityFeedback/);
  assert.match(refill, /discoverSourcesForCategory/);
  assert.match(refill, /queueStatus = 'approved'/);
  assert.match(refill, /contentType = 'app-guide'/);
  assert.match(refill, /appStoreUrl = appGuideSource.appStoreUrl/);
});

test('queue keeps weak legacy articles quarantined and only approves articles passing the full-depth gate', async () => {
  const queue = JSON.parse(await read('../src/content/queue/approved-articles.json'));
  assert.ok(Array.isArray(queue));
  const counts = new Map();
  const slugs = new Set();
  const allowedCategories = new Set(['mobile-apps', 'mobile-tips', 'pc-tips', 'technology', 'cyber-security', 'gadgets', 'internet-digital-services', 'ai-technology']);
  for (const article of queue) {
    assert.ok(['approved', 'needs-rewrite'].includes(article.queueStatus));
    assert.ok(!slugs.has(article.slug));
    slugs.add(article.slug);
    assert.ok(allowedCategories.has(article.category), `unknown category: ${article.category}`);
    counts.set(article.category, (counts.get(article.category) || 0) + 1);
    assert.ok(Array.isArray(article.sections) && article.sections.length >= 4);
    assert.ok(Array.isArray(article.faq) && article.faq.length >= 3);
    if (article.queueStatus === 'approved') assert.deepEqual(validateQueuedArticle(article), [], `${article.slug} must pass publisher preflight`);
    else assert.ok(validateQueuedArticle(article).length > 0 || article.manualQuarantine === true, `${article.slug} needs an explicit quarantine reason`);
  }
  assert.ok(counts.size <= allowedCategories.size);
  assert.ok(queue.some((article) => article.queueStatus === 'needs-rewrite'));
});


test('daily workflow publishes existing stock before refilling for a future run', async () => {
  const workflow = await readFile(new URL('../.github/workflows/daily-content.yml', import.meta.url), 'utf8');
  assert.ok(workflow.indexOf('Publish one article that was already approved before this run') < workflow.indexOf('Refill the approved article queue for a future publishing run'));
});

test('article step renderer does not add decorative arrows or a second ordered-list number', async () => {
  const page = await readFile(new URL('../src/pages/[category]/[slug].astro', import.meta.url), 'utf8');
  const styles = await readFile(new URL('../src/styles/global.css', import.meta.url), 'utf8');
  assert.match(page, /class="step-number"/);
  assert.doesNotMatch(page, /इस लेख की मुख्य बातें/);
  assert.match(page, /data\.readingTime/);
  assert.doesNotMatch(page, /step-arrow|aria-hidden="true">↓/);
  assert.match(styles, /article-steps ol\{list-style:none/);
  assert.doesNotMatch(styles, /step-arrow/);
});
