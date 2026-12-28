import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { validateEditorialCoherence } from '../scripts/lib/editorial-quality.mjs';

const readJson = async (relative) => JSON.parse(await readFile(new URL(relative, import.meta.url), 'utf8'));
const countWords = (value) => (String(value || '').match(/[\p{L}\p{N}]+/gu) || []).length;
const countSectionWords = (article) => article.sections.reduce((sum, section) => sum + section.paragraphs.reduce((part, paragraph) => part + countWords(paragraph), 0), 0);
const countTotalWords = (article) => countWords(article.intro)
  + countSectionWords(article)
  + article.steps.reduce((sum, step) => sum + countWords(step.title) + countWords(step.description), 0)
  + article.faq.reduce((sum, item) => sum + countWords(item.question) + countWords(item.answer), 0)
  + countWords(article.conclusion);

test('every approved stock guide is a comprehensive practical article, not a short template', async () => {
  const queue = await readJson('../src/content/queue/approved-articles.json');
  assert.ok(Array.isArray(queue) && queue.length >= 60);
  const seenSlugs = new Set();
  for (const article of queue) {
    assert.equal(article.queueStatus, 'approved', `${article.slug} must be approved`);
    assert.ok(!seenSlugs.has(article.slug), `duplicate slug ${article.slug}`);
    seenSlugs.add(article.slug);
    assert.ok(article.sections.length >= 6, `${article.slug}: needs six sections`);
    assert.ok(countSectionWords(article) >= 350, `${article.slug}: main explanation too short (${countSectionWords(article)} words)`);
    assert.ok(countTotalWords(article) >= 900, `${article.slug}: whole article too short (${countTotalWords(article)} words)`);
    assert.ok(article.sections.every((section) => section.paragraphs.length >= 2 && section.paragraphs.every((paragraph) => paragraph.length >= 120)), `${article.slug}: shallow section paragraph`);
    assert.ok(article.steps.length >= 5 && article.steps.every((step) => step.description.length >= 100), `${article.slug}: incomplete steps`);
    assert.ok(article.faq.length >= 5 && article.faq.every((item) => item.answer.length >= 80), `${article.slug}: incomplete FAQ`);
    assert.ok(article.sources.length >= 2 && new Set(article.sources.map((source) => source.url)).size >= 2, `${article.slug}: missing source URLs`);
    assert.ok(article.tags.length >= 4, `${article.slug}: missing topic tags`);
  }
});

test('queue articles do not repeat exact body paragraphs across topics', async () => {
  const queue = await readJson('../src/content/queue/approved-articles.json');
  const byParagraph = new Map();
  for (const article of queue) {
    for (const section of article.sections) {
      for (const paragraph of section.paragraphs) {
        const normalized = paragraph.normalize('NFKC').toLocaleLowerCase('hi-IN').replace(/\s+/g, ' ').trim();
        const previous = byParagraph.get(normalized);
        assert.ok(!previous, `same paragraph in ${previous} and ${article.slug}`);
        byParagraph.set(normalized, article.slug);
      }
    }
  }
});

test('queue JSON mirrors match the master approved queue', async () => {
  const queue = await readJson('../src/content/queue/approved-articles.json');
  for (const article of queue) {
    const mirror = await readJson(`../src/content/queue/${article.slug}.json`);
    assert.equal(mirror.queueStatus, 'approved', `${article.slug} mirror status`);
    assert.equal(mirror.title, article.title, `${article.slug} mirror title`);
    assert.equal(countSectionWords(mirror), countSectionWords(article), `${article.slug} mirror content`);
  }
});

test('replaced published evergreen guides meet the same depth standard', async () => {
  const files = [
    '../src/content/articles/internet-digital-services/email-inbox-organization-security.json',
    '../src/content/articles/ai-technology/write-better-ai-prompts.json',
    '../src/content/articles/gadgets/gadgets-cable.json',
    '../src/content/articles/cyber-security/cyber-security-email-security.json',
    '../src/content/articles/mobile-tips/app-permissions-basics.json',
    '../src/content/articles/technology/cloud-storage-selection-guide.json',
  ];
  for (const file of files) {
    const article = await readJson(file);
    assert.ok(countSectionWords(article) >= 350, `${file}: main body is shallow`);
    assert.ok(article.sections.length >= 6);
    assert.ok(article.faq.length >= 5);
    assert.ok(article.steps.length >= 5);
  }
});


test('all currently published articles pass sentence-duplication and heading-coherence checks', async () => {
  const root = new URL('../src/content/articles/', import.meta.url);
  const categories = await readdir(root, { withFileTypes: true });
  let checked = 0;
  for (const category of categories.filter((entry) => entry.isDirectory())) {
    const files = await readdir(new URL(`${category.name}/`, root));
    for (const file of files.filter((name) => name.endsWith('.json'))) {
      const article = JSON.parse(await readFile(new URL(`${category.name}/${file}`, root), 'utf8'));
      assert.deepEqual(validateEditorialCoherence(article), [], `${category.name}/${file}`);
      checked += 1;
    }
  }
  assert.ok(checked >= 20, `expected at least 20 published articles, found ${checked}`);
});

test('the reviewed app-install guide has six aligned sections and no repeated editorial sentences', async () => {
  const article = await readJson('../src/content/articles/mobile-apps/app-install-checklist.json');
  assert.equal(article.sections.length, 6);
  assert.deepEqual(validateEditorialCoherence(article), []);
  assert.ok(countTotalWords(article) >= 1400);
});
