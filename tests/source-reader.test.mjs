import test from 'node:test';
import assert from 'node:assert/strict';
import { extractPublishedDate, stripHtml } from '../scripts/lib/source-reader.mjs';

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
