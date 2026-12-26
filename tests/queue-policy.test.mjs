import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { refillBudgetForDate, advanceQueueSourceCursor, validateQueuedArticle, orderedQueueCandidates } from '../scripts/lib/queue-policy.mjs';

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
    sources: [{ title: 'Example documentation', publisher: 'Example publisher', url: 'https://example.com/docs' }, { title: 'Second official guide', publisher: 'Second publisher', url: 'https://example.org/guide' }],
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


test('the complete queue is topic-specific, sourced, and free of the retired generic template', async () => {
  const queue = JSON.parse(await readFile(new URL('../src/content/queue/approved-articles.json', import.meta.url), 'utf8'));
  assert.equal(queue.length, 69);
  const phrases = [
    'हर उपयोगकर्ता का काम, डिवाइस और जोखिम अलग होता है',
    'किसी एक संकेत को पूर्ण सुरक्षा, बेहतर प्रदर्शन या निश्चित परिणाम का प्रमाण न मानें',
    'आधिकारिक help सामग्री में उपलब्ध विकल्प और उनकी सीमाएँ पढ़ें',
    'एक बार में एक बदलाव करें और उसका असर जाँचें',
    'यह जाँच केवल पहली बार करने की चीज नहीं है',
  ];
  const allParagraphs = [];
  for (const article of queue) {
    assert.ok(article.sources?.length >= 2, `${article.slug}: कम-से-कम दो स्रोत जरूरी`);
    assert.ok(new Set(article.sources.map(source => source.publisher.trim().toLowerCase())).size >= 2, `${article.slug}: दो अलग प्रकाशक जरूरी`);
    const text = [article.intro, article.conclusion, ...article.sections.flatMap(s => [s.heading, ...s.paragraphs])].join(' ');
    for (const phrase of phrases) assert.ok(!text.includes(phrase), `${article.slug}: old template phrase found`);
    const paragraphs = [article.intro, ...article.sections.flatMap(s => s.paragraphs), article.conclusion];
    assert.equal(new Set(paragraphs).size, paragraphs.length, `${article.slug}: duplicate paragraph`);
    allParagraphs.push(...paragraphs.map(p => p.normalize('NFKC').replace(/\s+/g,' ').trim()));
  }
  assert.equal(new Set(allParagraphs).size, allParagraphs.length, 'queue में exact duplicate paragraphs नहीं होने चाहिए');
});


test('source cursor advances after a failed generation so the next retry can use another publisher window', () => {
  const state = { queueSourceCursors: { 'mobile-apps': 0 } };
  assert.equal(advanceQueueSourceCursor(state, 'mobile-apps', 6), 1);
  assert.equal(advanceQueueSourceCursor(state, 'mobile-apps', 6), 2);
  assert.equal(advanceQueueSourceCursor(state, 'mobile-apps', 6), 3);
  assert.equal(advanceQueueSourceCursor(state, 'one-source-category', 1), 0);
});
