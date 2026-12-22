import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPublishedDate, stripHtml, rotateSourceList, parseFeedItems, discoverSourcesForCategory, allowedByRobots, isSourceRelevantToCategory } from '../scripts/lib/source-reader.mjs';
import { CATEGORY_SOURCES, MAX_POSTS_PER_DAY, MAX_POSTS_PER_RUN, MAX_AI_ATTEMPTS_PER_RUN, MAX_AI_ATTEMPTS_PER_DAY, MAX_AI_ATTEMPTS_PER_CATEGORY, MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY, MAX_SOURCE_ARTICLES_PER_GEMINI, SOURCE_ROTATION_STEP } from '../scripts/sources.mjs';

// These tests avoid network access; the real publisher only fetches configured official HTML pages.
test('HTML extraction strips scripts and style blocks', () => {
  assert.equal(stripHtml('<article><h1>शीर्षक</h1><script>secret()</script><p>सामग्री</p></article>'), 'शीर्षक सामग्री');
});

test('date parser accepts meta article date', () => {
  const html = '<meta property="article:published_time" content="2026-12-09T12:30:00Z">';
  assert.equal(extractPublishedDate(html).toISOString(), '2026-12-09T12:30:00.000Z');
});

test('date parser skips pages with no publication date', () => {
  assert.equal(extractPublishedDate('<html><body><h1>Undated page</h1></body></html>'), null);
});


test('source rotation starts at the saved cursor and wraps around', () => {
  const sources = ['A', 'B', 'C', 'D', 'E'];
  assert.deepEqual(rotateSourceList(sources, 2), ['C', 'D', 'E', 'A', 'B']);
  assert.deepEqual(rotateSourceList(sources, 7), ['C', 'D', 'E', 'A', 'B']);
});

test('every category has enough publishers for rotation windows', () => {
  assert.ok(CATEGORY_SOURCES.every((category) => category.sources.length >= MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY));
  const apps = CATEGORY_SOURCES.find((category) => category.slug === 'mobile-apps');
  assert.ok(apps.sources.some((source) => source.type === 'feed'), 'मोबाइल ऐप्स में RSS/Atom स्रोत होने चाहिए');
  assert.ok(apps.sources.length >= 6, 'मोबाइल ऐप्स के लिए पर्याप्त अलग प्रकाशक होने चाहिए');
  assert.equal(MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY, 6);
  assert.equal(MAX_SOURCE_ARTICLES_PER_GEMINI, 3);
  assert.equal(SOURCE_ROTATION_STEP, 3);
});

test('per-run and daily publishing budgets preserve the two-post free-tier target', () => {
  assert.equal(MAX_POSTS_PER_DAY, 2);
  assert.equal(MAX_POSTS_PER_RUN, 1);
  assert.equal(MAX_AI_ATTEMPTS_PER_RUN, 3);
  assert.equal(MAX_AI_ATTEMPTS_PER_CATEGORY, 2);
  assert.ok(MAX_AI_ATTEMPTS_PER_CATEGORY < MAX_AI_ATTEMPTS_PER_RUN, 'एक category को पूरा run-budget नहीं लेना चाहिए');
  assert.equal(MAX_AI_ATTEMPTS_PER_DAY, 9);
});

test('source discovery rotates publishers and takes at most one article from each publisher', async () => {
  const publishers = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
  const category = {
    sources: publishers.map((publisher) => ({
      publisher,
      indexUrl: `https://${publisher.toLowerCase()}.example.test/index`,
      allowHosts: [`${publisher.toLowerCase()}.example.test`],
    })),
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/robots.txt') return new Response('', { status: 404 });
    if (url.pathname === '/index') {
      const name = url.hostname.split('.')[0];
      const links = Array.from({ length: 3 }, (_, index) =>
        `<a href="/2026/12/15/${name}-article-story-${index}">A sufficiently descriptive title for ${name} article ${index}</a>`,
      ).join('');
      return new Response(links, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    const title = `A sufficiently long source article title from ${url.hostname}`;
    const body = 'This source article contains enough factual detail for the extraction test. '.repeat(14);
    const article = `<meta property="article:published_time" content="2026-12-15T08:00:00Z"><article><h1>${title}</h1><p>${body}</p></article>`;
    return new Response(article, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  };

  try {
    const discovered = await (await import('../scripts/lib/source-reader.mjs')).discoverSourcesForCategory(
      category,
      [],
      new Date('2026-12-15T10:00:00Z'),
      1,
    );
    assert.deepEqual(discovered.map((item) => item.publisher), ['Bravo', 'Charlie', 'Delta']);
    assert.equal(new Set(discovered.map((item) => item.publisher)).size, discovered.length);
    assert.equal(discovered.length, 3);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('RSS parser extracts dated article candidates and rejects external hosts', () => {
  const xml = `<?xml version="1.0"?><rss><channel>
    <item><title>Official app update brings new privacy controls</title><link>https://apps.example.test/news/privacy-controls</link><pubDate>Thu, 17 Dec 2026 06:00:00 GMT</pubDate></item>
    <item><title>External article should be ignored completely</title><link>https://outside.example.test/story</link><pubDate>Thu, 17 Dec 2026 06:00:00 GMT</pubDate></item>
  </channel></rss>`;
  const items = parseFeedItems(xml, 'https://apps.example.test/feed.xml', ['apps.example.test']);
  assert.equal(items.length, 1);
  assert.equal(items[0].anchorText, 'Official app update brings new privacy controls');
  assert.equal(items[0].url, 'https://apps.example.test/news/privacy-controls');
  assert.equal(new Date(items[0].publishedAt).toISOString(), '2026-12-17T06:00:00.000Z');
});

test('Atom parser reads alternate links and CDATA titles', () => {
  const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry>
    <title type="html"><![CDATA[New messaging app features arrive this month]]></title>
    <link rel="alternate" type="text/html" href="https://apps.example.test/blog/new-features" />
    <updated>2026-12-16T12:00:00Z</updated>
  </entry></feed>`;
  const items = parseFeedItems(xml, 'https://apps.example.test/atom.xml', ['apps.example.test']);
  assert.equal(items.length, 1);
  assert.equal(items[0].anchorText, 'New messaging app features arrive this month');
  assert.equal(items[0].url, 'https://apps.example.test/blog/new-features');
  assert.equal(items[0].publishedAt, '2026-12-16T12:00:00Z');
});

test('RSS discovery uses the feed publication date when the article page has no date', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/robots.txt') return new Response('', { status: 404 });
    if (url.pathname === '/feed.xml') {
      const xml = `<rss><channel><item><title>Official messaging app update adds useful privacy features</title><link>https://apps-feed.example.test/article/privacy-features</link><pubDate>Wed, 16 Dec 2026 08:00:00 GMT</pubDate></item></channel></rss>`;
      return new Response(xml, { status: 200, headers: { 'content-type': 'application/rss+xml' } });
    }
    const body = 'This official article explains the new app privacy controls, how people can review permissions, and what the update changes in everyday use. '.repeat(9);
    const article = `<html><head><title>Official messaging app update adds useful privacy features</title></head><body><article><h1>Official messaging app update adds useful privacy features</h1><p>${body}</p></article></body></html>`;
    return new Response(article, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  };

  try {
    const discovered = await discoverSourcesForCategory({
      sources: [{ publisher: 'Example App News', type: 'feed', indexUrl: 'https://apps-feed.example.test/feed.xml', allowHosts: ['apps-feed.example.test'] }],
    }, [], new Date('2026-12-17T10:00:00Z'), 0);
    assert.equal(discovered.length, 1);
    assert.equal(discovered[0].publisher, 'Example App News');
    assert.equal(discovered[0].publishedAt, '2026-12-16T08:00:00.000Z');
  } finally {
    globalThis.fetch = originalFetch;
  }
});



test('source list removes repeatedly blocked publishers and gives each category a six-publisher scan window', () => {
  const blockedPublishers = new Set([
    'Android Developers', 'Android Authority', 'TechRadar', 'TechRadar Phones',
    'Windows Central', 'PCWorld How-To', "Tom's Hardware", 'Apple Newsroom',
    'Samsung Global Newsroom', 'CISA Cybersecurity Advisories', 'Microsoft Security Blog',
  ]);
  for (const category of CATEGORY_SOURCES) {
    assert.equal(category.sources.length, 6, `${category.slug} should have six active candidates`);
    for (const source of category.sources) assert.equal(blockedPublishers.has(source.publisher), false, source.publisher);
  }
});

test('robots rules prefer the matching TechBySSBot group over the wildcard group', () => {
  const rules = [
    'User-agent: *',
    'Disallow: /news',
    'Disallow: /private',
    'User-agent: TechBySSBot',
    'Allow: /news',
    'Disallow: /private$',
  ].join('\n');
  assert.equal(allowedByRobots(rules, '/news/latest-story', 'TechBySSBot'), true);
  assert.equal(allowedByRobots(rules, '/private', 'TechBySSBot'), false);
  assert.equal(allowedByRobots(rules, '/news/latest-story', 'OtherBot'), false);
});


test('robots matching uses the most specific product token when multiple agent tokens match', () => {
  const rules = [
    'User-agent: TechBy',
    'Disallow: /',
    'User-agent: TechBySSBot',
    'Allow: /articles/',
    'Disallow: /private',
  ].join('\n');
  assert.equal(allowedByRobots(rules, '/articles/story', 'TechBySSBot'), true);
  assert.equal(allowedByRobots(rules, '/private/story', 'TechBySSBot'), false);
});

test('category relevance filters developer-only and corporate-board articles before Gemini', () => {
  assert.equal(isSourceRelevantToCategory('mobile-apps', {
    publisher: 'Google Play News',
    title: 'New API tools for Android app developers',
    text: 'This release is intended for developers building apps.',
  }), false);
  assert.equal(isSourceRelevantToCategory('pc-tips', {
    publisher: 'Mozilla',
    title: 'Mozilla Thunderbird welcomes new members to its board of directors',
    text: 'The announcement discusses new corporate board appointments.',
  }), false);
  assert.equal(isSourceRelevantToCategory('pc-tips', {
    publisher: 'Windows Experience Blog',
    title: 'Windows 11 accessibility settings improve keyboard navigation',
    text: 'The article explains Windows settings and useful keyboard navigation options.',
  }), true);
  assert.equal(isSourceRelevantToCategory('mobile-apps', {
    publisher: 'Signal Blog',
    title: 'Introducing Secure Backups for Signal',
    text: 'Signal users can protect message history with secure backups.',
  }), true);
});

test('source discovery skips a corporate board announcement and takes the relevant PC tips article', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/robots.txt') return new Response('', { status: 404 });
    if (url.pathname === '/index') {
      return new Response([
        '<a href="/2026/12/10/mozilla-board">Mozilla Thunderbird welcomes new members to its board of directors after corporate appointments</a>',
        '<a href="/2026/12/11/windows-accessibility">Windows 11 accessibility settings add useful keyboard navigation controls for PC users</a>',
      ].join(''), { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
    }
    const board = url.pathname.includes('mozilla-board');
    const title = board
      ? 'Mozilla Thunderbird welcomes new members to its board of directors'
      : 'Windows 11 accessibility settings add useful keyboard navigation controls';
    const body = board
      ? 'Mozilla announced corporate board appointments and leadership changes. '.repeat(18)
      : 'Windows 11 accessibility settings include keyboard navigation options, display controls, and practical ways to make PC use easier. '.repeat(12);
    const html = `<meta property="article:published_time" content="2026-12-11T08:00:00Z"><article><h1>${title}</h1><p>${body}</p></article>`;
    return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } });
  };
  const originalLog = console.log;
  const messages = [];
  console.log = (message) => messages.push(String(message));
  try {
    const found = await discoverSourcesForCategory({
      slug: 'pc-tips',
      sources: [{ publisher: 'Mozilla', indexUrl: 'https://category-filter-unique.example.test/index', allowHosts: ['category-filter-unique.example.test'] }],
    }, [], new Date('2026-12-21T10:00:00Z'), 0);
    assert.equal(found.length, 1);
    assert.match(found[0].title, /Windows 11 accessibility/);
    assert.ok(messages.some((message) => message.includes('[topic-skip] pc-tips')));
  } finally {
    globalThis.fetch = originalFetch;
    console.log = originalLog;
  }
});

test('robots.txt HTTP errors are reported distinctly and blocked sources are not fetched', async () => {
  const originalFetch = globalThis.fetch;
  const originalLog = console.log;
  const messages = [];
  let indexRequested = false;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/robots.txt') return new Response('Forbidden', { status: 403 });
    indexRequested = true;
    return new Response('<html></html>', { status: 200, headers: { 'content-type': 'text/html' } });
  };
  console.log = (message) => messages.push(String(message));
  try {
    const found = await discoverSourcesForCategory({ sources: [{
      publisher: 'Robots Blocked Test', indexUrl: 'https://robots-blocked-unique.example.test/news', allowHosts: ['robots-blocked-unique.example.test'],
    }] }, [], new Date('2026-12-20T10:00:00Z'), 0);
    assert.deepEqual(found, []);
    assert.equal(indexRequested, false);
    assert.ok(messages.some((message) => message.includes('robots.txt उपलब्ध नहीं हुआ')));
  } finally {
    globalThis.fetch = originalFetch;
    console.log = originalLog;
  }
});

test('mobile-apps news filtering rejects Play developer/API announcements even if Android is mentioned', () => {
  assert.equal(isSourceRelevantToCategory('mobile-apps', {
    publisher: 'Google Android',
    title: 'Google Play developer tools and new API for app developers',
    text: 'Android app developers can use these APIs to publish products.',
  }), false);
  assert.equal(isSourceRelevantToCategory('mobile-apps', {
    publisher: 'Google Android',
    title: 'Google Maps app adds a new feature for everyday navigation',
    text: 'The change affects people using the Google Maps Android app.',
  }), true);
});

test('evergreen official app help pages can be used without a publication date and retain the Play Store listing link', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (input) => {
    const url = new URL(input);
    if (url.pathname === '/robots.txt') return new Response('', { status: 404 });
    if (url.pathname === '/help') {
      return new Response('<a href="/help/account-security-guide">How to protect your Example App account with privacy and security settings</a>', {
        status: 200, headers: { 'content-type': 'text/html; charset=utf-8' },
      });
    }
    const body = 'This official help article explains how users can open the account settings, review available privacy controls, turn on the documented security option, and check active sessions. It describes the purpose and limits of each setting and gives clear user-facing guidance. '.repeat(5);
    return new Response(`<html><head><title>How to protect your Example App account</title></head><body><article><h1>How to protect your Example App account</h1><p>${body}</p></article></body></html>`, {
      status: 200, headers: { 'content-type': 'text/html; charset=utf-8' },
    });
  };
  try {
    const { discoverAppGuideSources } = await import('../scripts/lib/source-reader.mjs');
    const found = await discoverAppGuideSources({
      slug: 'mobile-apps',
      appGuides: [{
        appName: 'Example App',
        packageName: 'com.example.app',
        publisher: 'Example App Help',
        indexUrl: 'https://example-app-help.test/help',
        allowHosts: ['example-app-help.test'],
      }],
    }, [], new Date('2026-12-22T10:00:00Z'), 0);
    assert.equal(found.length, 1);
    assert.equal(found[0].contentMode, 'app-guide');
    assert.equal(found[0].appName, 'Example App');
    assert.equal(found[0].publishedAt, null);
    assert.equal(found[0].appStoreUrl, 'https://play.google.com/store/apps/details?id=com.example.app');
    assert.ok(found[0].text.length >= 700);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
