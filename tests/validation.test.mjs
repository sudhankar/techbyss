import test from 'node:test';
import assert from 'node:assert/strict';
import { indiaDate, makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle } from '../scripts/lib/validation.mjs';
import { extractPublishedDate, stripHtml } from '../scripts/lib/source-reader.mjs';
import { validateEditorialCoherence, validateGeneratedEditorialPatterns } from '../scripts/lib/editorial-quality.mjs';


test('editorial gate rejects a heading whose section discusses a different topic', () => {
  const article = { sections: [{ heading: 'Permissions को feature से मिलाएँ', paragraphs: ['Reviews और ratings पढ़ें तथा शिकायतों के उत्तर देखें।', 'Download count को अकेले भरोसे का प्रमाण न मानें।'] }] };
  assert.ok(validateEditorialCoherence(article).some((message) => message.includes('शीर्षक')));
});

test('editorial gate rejects a sentence repeated between intro and main section', () => {
  const repeated = 'यह वाक्य उदाहरण के रूप में बार-बार दोहराया गया है और पाठक को नई जानकारी नहीं देता।';
  const article = { intro: repeated, sections: [{ heading: 'विषय की जाँच करें', paragraphs: [repeated, 'यह अलग जानकारी वाला दूसरा पैराग्राफ है।'] }] };
  assert.ok(validateEditorialCoherence(article).some((message) => message.includes('दोहराया')));
});

test('slug generator produces stable lowercase URL segments', () => {
  assert.equal(makeSlug('AI की नई सुविधा! 2026'), 'ai-2026');
});

test('India date uses Asia/Kolkata timezone', () => {
  assert.equal(indiaDate(new Date('2026-12-10T20:00:00.000Z')), '2026-12-11');
});

test('title normalization removes punctuation and repeated whitespace', () => {
  assert.equal(normalizeTitle('AI: नई सुविधा!'), normalizeTitle('AI नई-सुविधा'));
});

test('HTML text extraction removes script and style content', () => {
  assert.equal(stripHtml('<h1>नमस्ते</h1><script>bad()</script><style>.x{}</style><p>दुनिया</p>'), 'नमस्ते दुनिया');
});

test('publication date is read from JSON-LD', () => {
  const html = '<script type="application/ld+json">{"@type":"NewsArticle","datePublished":"2026-12-09T10:00:00Z"}</script>';
  assert.equal(extractPublishedDate(html).toISOString(), '2026-12-09T10:00:00.000Z');
});

test('validation rejects an AI draft with too few references and sections', () => {
  const errors = validateGeneratedArticle({ publishable: true, title: 'एक पर्याप्त लंबा टेक्नोलॉजी लेख शीर्षक', description: 'यह एक पर्याप्त लंबा विवरण है जो स्वचालित लेख के बारे में बताता है और उचित सीमा के भीतर है।', intro: 'लंबा परिचय '.repeat(35), keyPoints: ['1','2','3','4'], sections: [], faq: [], conclusion: 'लंबा निष्कर्ष '.repeat(20), tags: ['a','b','c'], sourceIndexes: [], slug: 'sample-article' }, { category: { slug: 'ai-technology' }, sources: [] });
  assert.ok(errors.some((message) => message.includes('स्रोत')));
  assert.ok(errors.some((message) => message.includes('6 विषय-विशेष मुख्य सेक्शन')));
});


test('validation treats publishable:false as a single editorial rejection, not a list of draft defects', () => {
  const reason = 'स्रोत इस श्रेणी के विषय से मेल नहीं खाते।';
  const errors = validateGeneratedArticle({ publishable: false, reason }, {
    category: { slug: 'mobile-apps' },
    sources: [],
  });
  assert.deepEqual(errors, [reason]);
});

test('validation rejects long verbatim phrase copied from a source', () => {
  const phrase = 'यह आधिकारिक स्रोत का लगातार बारह शब्दों वाला परीक्षण वाक्य है जो नकल की जाँच करेगा';
  const article = {
    publishable: true,
    title: 'एक पर्याप्त लंबा टेक्नोलॉजी लेख शीर्षक',
    description: 'यह एक पर्याप्त लंबा विवरण है जो स्वचालित लेख के बारे में बताता है और उचित सीमा के भीतर है।',
    intro: 'यह विस्तृत परिचय है। '.repeat(20),
    keyPoints: ['एक', 'दो', 'तीन', 'चार'],
    sections: Array.from({ length: 5 }, (_, index) => ({ heading: `सेक्शन ${index}`, paragraphs: [phrase, 'यह दूसरा अलग और उपयोगी पैराग्राफ है। '.repeat(8)] })),
    faq: [{ question: 'प्रश्न एक?', answer: 'उत्तर।' }, { question: 'प्रश्न दो?', answer: 'उत्तर।' }, { question: 'प्रश्न तीन?', answer: 'उत्तर।' }],
    conclusion: 'यह एक पर्याप्त विस्तृत निष्कर्ष है। '.repeat(8),
    tags: ['एक', 'दो', 'तीन'],
    sourceIndexes: [1],
    slug: 'sample-article',
  };
  const errors = validateGeneratedArticle(article, { category: { slug: 'technology' }, sources: [{ text: `आरंभ। ${phrase} अंत।` }] });
  assert.ok(errors.some((message) => message.includes('12 या अधिक शब्द')));
});


test('known brand spellings are normalized to official English names', () => {
  assert.equal(normalizeKnownBrandNames('टेकबिस और क्लाउडफ्लेयर पर जेमिनी'), 'TechBySS और Cloudflare पर Gemini');
});

test('step-by-step instructions accept a valid optional sequence', () => {
  const result = normalizeKnownBrandNames({ steps: [{ title: 'चरण 1', description: 'पहले सेटिंग खोलें और विकल्प चुनें।' }] });
  assert.equal(result.steps[0].title, 'चरण 1');
});


test('originality check scans the introduction, not only section paragraphs', () => {
  const copiedPhrase = 'यह आधिकारिक स्रोत का लगातार बारह शब्दों वाला परीक्षण वाक्य है जो नकल की जाँच करेगा';
  const article = {
    publishable: true,
    title: 'एक पर्याप्त लंबा टेक्नोलॉजी लेख शीर्षक',
    description: 'यह एक पर्याप्त लंबा विवरण है जो स्वचालित लेख के बारे में बताता है और उचित सीमा के भीतर है।',
    intro: `${copiedPhrase} ${'यह स्वतंत्र परिचय है। '.repeat(20)}`,
    keyPoints: ['एक','दो','तीन','चार'],
    sections: Array.from({ length: 5 }, (_, index) => ({ heading: `सेक्शन ${index}`, paragraphs: ['यह अलग और उपयोगी पैराग्राफ है। '.repeat(8), 'यह दूसरा स्वतंत्र पैराग्राफ है। '.repeat(8)] })),
    faq: [{ question: 'प्रश्न एक?', answer: 'उत्तर।' }, { question: 'प्रश्न दो?', answer: 'उत्तर।' }, { question: 'प्रश्न तीन?', answer: 'उत्तर।' }],
    conclusion: 'यह एक पर्याप्त विस्तृत स्वतंत्र निष्कर्ष है। '.repeat(8),
    tags: ['एक','दो','तीन'],
    sourceIndexes: [1],
    slug: 'sample-article',
  };
  const errors = validateGeneratedArticle(article, {
    category: { slug: 'technology' },
    sources: [{ text: `आरंभ। ${copiedPhrase} अंत।` }],
  });
  assert.ok(errors.some((message) => message.includes('12 या अधिक शब्द')));
});

test('originality check requires references to two publishers when two sources are supplied', () => {
  const article = {
    publishable: true,
    title: 'एक पर्याप्त लंबा टेक्नोलॉजी लेख शीर्षक',
    description: 'यह एक पर्याप्त लंबा विवरण है जो स्वचालित लेख के बारे में बताता है और उचित सीमा के भीतर है।',
    intro: 'यह स्वतंत्र और पर्याप्त विस्तृत परिचय है। '.repeat(10),
    keyPoints: ['एक','दो','तीन','चार'],
    sections: Array.from({ length: 5 }, (_, index) => ({ heading: `सेक्शन ${index}`, paragraphs: ['यह अलग और उपयोगी पैराग्राफ है। '.repeat(8), 'यह दूसरा स्वतंत्र पैराग्राफ है। '.repeat(8)] })),
    faq: [{ question: 'प्रश्न एक?', answer: 'उत्तर।' }, { question: 'प्रश्न दो?', answer: 'उत्तर।' }, { question: 'प्रश्न तीन?', answer: 'उत्तर।' }],
    conclusion: 'यह एक पर्याप्त विस्तृत स्वतंत्र निष्कर्ष है। '.repeat(8),
    tags: ['एक','दो','तीन'],
    sourceIndexes: [1, 1],
    slug: 'sample-article',
  };
  const errors = validateGeneratedArticle(article, {
    category: { slug: 'technology' },
    sources: [{ publisher: 'पहला प्रकाशक', url: 'https://example.com/one', text: 'पहला स्रोत तथ्यात्मक जानकारी देता है।' }, { publisher: 'दूसरा प्रकाशक', url: 'https://example.org/two', text: 'दूसरा स्रोत अलग तथ्यात्मक जानकारी देता है।' }],
  });
  assert.ok(errors.some((message) => message.includes('प्रकाशकों')));
});


test('generated drafts reject repeated description, intro outlines, and generic step/conclusion filler', () => {
  const description = 'यह एक स्पष्ट विवरण है जो विषय के मुख्य उपयोग और पाठक के काम को समझाता है।';
  const errors = validateGeneratedEditorialPatterns({
    description,
    intro: `${description} इस लेख में पहला कदम और दूसरा कदम पर क्रम से चर्चा है।`,
    steps: [{ title: 'पहला कदम', description: 'काम करें। इस चरण में उपलब्ध विकल्प की पुष्टि करें, चुना हुआ बदलाव दर्ज करें और उसी सुविधा में परिणाम जाँचें।' }],
    conclusion: 'अगला व्यावहारिक कदम है: वही काम फिर करें।',
  });
  assert.ok(errors.some((message) => message.includes('description की वही पंक्ति')));
  assert.ok(errors.some((message) => message.includes('template filler')));
  assert.ok(errors.some((message) => message.includes('Step')));
  assert.ok(errors.some((message) => message.includes('generic template')));
});
