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

test('responsive Adsterra sizes and IDs are centralized in the ads config', async () => {
  const config = await read('../src/config/ads.ts');
  const component = await read('../src/components/AdSlot.astro');
  assert.match(config, /47f419bd00d4d9e5f902c86a64983e62/);
  assert.match(config, /fda17c0dc1f66136a79b88eb517ecb84/);
  assert.match(config, /width:\s*320/);
  assert.match(config, /height:\s*50/);
  assert.match(config, /width:\s*728/);
  assert.match(config, /height:\s*90/);
  assert.match(config, /desktopMinWidth:\s*820/);
  assert.match(config, /e115aaed31730008e87fffd38c5e3469/);
  assert.match(component, /data-desktop-key=\{ADS\.banner\.desktop\.key\}/);
  assert.match(component, /data-mobile-key=\{ADS\.banner\.mobile\.key\}/);
  assert.match(component, /ADS\.native\.src/);
  assert.match(component, /data-cfasync="false"/);
  assert.ok(component.includes('<\\/script>'), 'Adsterra parser injection must emit a real closing script tag');
  assert.ok(!component.includes('<\\\\/script>'), 'Avoid a literal backslash in the injected HTML closing tag');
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


test('article pages build relevance-ranked internal links and topic navigation from the content collection', async () => {
  const article = await read('../src/pages/[category]/[slug].astro');
  assert.match(article, /currentTags/);
  assert.match(article, /sharedTags/);
  assert.match(article, /class="internal-links"/);
  assert.match(article, /class="sidebar-topics"/);
});

test('steps text has a high-contrast light-theme override', async () => {
  const css = await read('../src/styles/global.css');
  assert.match(css, /\.article-steps p\s*\{[^}]*color:\s*#40596e/s);
  assert.match(css, /filter:\s*none/);
  assert.match(css, /opacity:\s*1/);
});


test('all pages expose a large Open Graph and Twitter preview image', async () => {
  const layout = await read('../src/layouts/BaseLayout.astro');
  assert.match(layout, /og:image" content=\{absoluteSocialImage\}/);
  assert.match(layout, /og:image:width" content="1200"/);
  assert.match(layout, /og:image:height" content="630"/);
  assert.match(layout, /twitter:card" content="summary_large_image"/);
  assert.match(layout, /twitter:image" content=\{absoluteSocialImage\}/);
  assert.match(layout, /socialImage = `\$\{SITE\.url\}\/og-cover\.jpg`/);
});
