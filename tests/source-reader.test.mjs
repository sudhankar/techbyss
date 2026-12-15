import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPublishedDate, stripHtml, rotateSourceList } from '../scripts/lib/source-reader.mjs';
import { CATEGORY_SOURCES, MAX_POSTS_PER_DAY, MAX_AI_ATTEMPTS_PER_DAY, MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY, MAX_SOURCE_ARTICLES_PER_GEMINI, SOURCE_ROTATION_STEP } from '../scripts/sources.mjs';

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
  assert.equal(MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY, 4);
  assert.equal(MAX_SOURCE_ARTICLES_PER_GEMINI, 3);
  assert.equal(SOURCE_ROTATION_STEP, 3);
});

test('daily publishing and AI-attempt limits remain unchanged', () => {
  assert.equal(MAX_POSTS_PER_DAY, 2);
  assert.equal(MAX_AI_ATTEMPTS_PER_DAY, 4);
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
