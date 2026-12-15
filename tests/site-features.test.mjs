import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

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

test('Adsterra component contains the exact banner and native unit identifiers', async () => {
  const component = await read('../src/components/AdSlot.astro');
  assert.match(component, /47f419bd00d4d9e5f902c86a64983e62/);
  assert.match(component, /bauval\.org\/22\//);
  assert.match(component, /height': 50/);
  assert.match(component, /width': 320/);
  assert.match(component, /e115aaed31730008e87fffd38c5e3469/);
  assert.match(component, /bauval\.org\/21\//);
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
