import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { refillBudgetForDate, validateQueuedArticle, orderedQueueCandidates } from '../scripts/lib/queue-policy.mjs';

function validArticle(overrides = {}) {
  return {
    slug: 'email-security-guide',
    title: 'ईमेल खाते को सुरक्षित रखने की checklist',
    description: 'ईमेल खाते को सुरक्षित रखने के लिए मजबूत पासवर्ड, MFA और रिकवरी विकल्पों की जाँच करें।'.padEnd(70, ' '),
    intro: 'ईमेल सुरक्षा का परिचय। '.repeat(20),
    conclusion: 'ईमेल खाते की सुरक्षा के लिए नियमित जाँच और मजबूत प्रमाणीकरण अपनाएँ। '.repeat(4),
    keyPoints: ['एक', 'दो', 'तीन', 'चार'],
    sections: Array.from({ length: 4 }, (_, i) => ({ heading: `सेक्शन ${i + 1}`, paragraphs: ['जानकारी '.repeat(20), 'उपयोगी जानकारी '.repeat(20)] })),
    faq: [{ q: 'एक?', a: 'उत्तर' }, { q: 'दो?', a: 'उत्तर' }, { q: 'तीन?', a: 'उत्तर' }],
    tags: ['ईमेल', 'सुरक्षा', 'गाइड'],
    sources: [],
    ...overrides,
  };
}

test('39-character Hindi title is valid when it meets the actual 18-character minimum', () => {
  assert.equal(validArticle().title.length, 39);
  assert.deepEqual(validateQueuedArticle(validArticle()), []);
});

test('an invalid queue item can be skipped while later approved items remain candidates', () => {
  const queue = [
    { queueStatus: 'approved', category: 'cyber-security', slug: 'bad', title: 'छोटा' },
    { ...validArticle(), queueStatus: 'approved', category: 'technology' },
  ];
  const ordered = orderedQueueCandidates(queue, ['cyber-security', 'technology']);
  assert.equal(ordered.length, 2);
  assert.ok(validateQueuedArticle(ordered[0].article).length > 0);
  assert.deepEqual(validateQueuedArticle(ordered[1].article), []);
});

test('refill budget is independent of current queue stock and resets on India-date change', () => {
  const state = { queueRefillStats: { date: '2026-12-25', generatedCount: 1 } };
  assert.deepEqual(refillBudgetForDate(state, '2026-12-25', 2), { generatedCount: 1, remaining: 1 });
  assert.deepEqual(refillBudgetForDate(state, '2026-12-26', 2), { generatedCount: 0, remaining: 2 });
  assert.deepEqual(refillBudgetForDate(state, '2026-12-25', 2), { generatedCount: 1, remaining: 1 });
});

test('every article currently remaining in the live queue passes publisher preflight rules', async () => {
  const queue = JSON.parse(await readFile(new URL('../src/content/queue/approved-articles.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(queue));
  const slugs = queue.map(article => article.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'queue में duplicate slug नहीं होने चाहिए');
  const failures = queue.flatMap(article => validateQueuedArticle(article).map(error => `${article.slug}: ${error}`));
  assert.deepEqual(failures, []);
});
