import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { refillBudgetForDate, validateQueuedArticle, orderedQueueCandidates } from '../scripts/lib/queue-policy.mjs';

function validArticle(overrides = {}) {
  const paragraphFor = (sectionIndex, paragraphIndex) => Array.from({ length: 85 }, (_, i) => `ईमेल सुरक्षा सेक्शन ${sectionIndex + 1} पैराग्राफ ${paragraphIndex + 1} उदाहरण ${i + 1} में उपयोगकर्ता पहले स्थिति दर्ज करता है, फिर उपलब्ध विकल्पों की तुलना और परिणाम की पुष्टि करता है।`).join(' ');
  return {
    slug: 'email-security-guide',
    title: 'ईमेल खाते को सुरक्षित रखने की checklist',
    description: 'ईमेल खाते की सुरक्षा के लिए पासवर्ड, बहु-स्तरीय प्रमाणीकरण, रिकवरी विकल्प और अनजान access की व्यवस्थित जाँच करना सीखें। यह मार्गदर्शिका सुरक्षित प्रक्रिया और परिणाम की पुष्टि भी समझाती है।',
    intro: 'ईमेल सुरक्षा का विस्तृत परिचय। इस लेख में account recovery, login alerts और MFA के बीच संबंध समझें। पहले अपने account में recovery email और phone number की मौजूदा स्थिति देखें। फिर sessions और forwarding settings की जाँच करें। किसी अनजान login पर link दबाने के बजाय official account page खोलें। हर बदलाव के बाद दूसरे device से sign-in करके परिणाम verify करें। अपने निष्कर्ष सुरक्षित जगह लिखें ताकि आगे समस्या आए तो तुलना कर सकें।',
    conclusion: 'ईमेल खाते की सुरक्षा के लिए नियमित जाँच करें। Recovery email और phone number वर्तमान रखें। नया login दिखे तो official account page से session की पुष्टि करें। बदलाव के बाद दूसरे device से sign-in जाँचें और recovery details सुरक्षित स्थान पर रखें। इससे समस्या आने पर अगला कदम स्पष्ट रहेगा।',
    keyPoints: ['पासवर्ड और passkey में अंतर समझें तथा सुरक्षित विकल्प चुनें', 'MFA को उपलब्ध सुरक्षित तरीके से चालू करें और recovery जाँचें', 'Recovery details की वर्तमान स्थिति और पहुँच सत्यापित करें', 'Forwarding और linked access की अनजान entries हटाएँ', 'संदिग्ध login पर सुरक्षित channel से कार्रवाई करें'],
    sections: Array.from({ length: 6 }, (_, i) => ({ heading: `ईमेल सुरक्षा का व्यावहारिक सेक्शन ${i + 1}`, paragraphs: [paragraphFor(i, 0), paragraphFor(i, 1)] })),
    steps: Array.from({ length: 6 }, (_, i) => ({ title: `ईमेल सुरक्षा चरण ${i + 1}`, description: `चरण ${i + 1} में मौजूदा स्थिति जाँचें और उसका विवरण दर्ज करें। चरण ${i + 1} के उपलब्ध विकल्पों की तुलना करें तथा account पर उसके असर को समझें। अंत में device ${i + 1} पर परिणाम verify करें।` })),
    faq: Array.from({ length: 5 }, (_, i) => ({ q: `ईमेल सुरक्षा से जुड़ा प्रश्न ${i + 1}?`, a: `प्रश्न ${i + 1} के संदर्भ में सुविधा का उद्देश्य और account पर उसका असर समझें। प्रश्न ${i + 1} के विकल्पों की तुलना करें और बदलाव के बाद सुरक्षित तरीके से परिणाम जाँचें।` })),
    tags: ['ईमेल', 'सुरक्षा', 'MFA', 'रिकवरी'],
    sources: [{ publisher: 'Example A', title: 'Official guide A', url: 'https://example.com/a' }, { publisher: 'Example B', title: 'Official guide B', url: 'https://example.org/b' }],
    ...overrides,
  };
}

test('39-character Hindi title is valid when it meets the actual 18-character minimum and the article is comprehensive', () => {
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
  const state = { queueRefillStats: { date: '2026-12-25', generatedCount: 1, attemptCount: 4 } };
  assert.deepEqual(refillBudgetForDate(state, '2026-12-25', 2, 9), { generatedCount: 1, remaining: 1, attemptCount: 4, remainingAttempts: 5 });
  assert.deepEqual(refillBudgetForDate(state, '2026-12-26', 2, 9), { generatedCount: 0, remaining: 2, attemptCount: 0, remainingAttempts: 9 });
  assert.deepEqual(refillBudgetForDate(state, '2026-12-25', 2, 9), { generatedCount: 1, remaining: 1, attemptCount: 4, remainingAttempts: 5 });
});

test('only full-depth stock items remain approved; short legacy items are quarantined', async () => {
  const queue = JSON.parse(await readFile(new URL('../src/content/queue/approved-articles.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(queue));
  const slugs = queue.map(article => article.slug);
  assert.equal(new Set(slugs).size, slugs.length, 'queue में duplicate slug नहीं होने चाहिए');
  const approved = queue.filter((article) => article.queueStatus === 'approved');
  const quarantined = queue.filter((article) => article.queueStatus === 'needs-rewrite');
  assert.ok(approved.length < queue.length);
  assert.equal(approved.filter((article) => validateQueuedArticle(article).length === 0).length, approved.length);
  assert.ok(quarantined.every((article) => article.queueError && (validateQueuedArticle(article).length > 0 || article.manualQuarantine === true)));
  assert.ok(queue.every((article) => ['approved', 'needs-rewrite'].includes(article.queueStatus)));
});


test('an app guide can use one official support source and keeps its listing metadata', () => {
  const article = validArticle({
    contentType: 'app-guide',
    appName: 'Example App',
    appStoreUrl: 'https://play.google.com/store/apps/details?id=org.example.app',
    sources: [{ publisher: 'Example App Help', title: 'Official app help', url: 'https://example.com/help' }],
  });
  assert.deepEqual(validateQueuedArticle(article), []);
});
