import test from 'node:test';
import assert from 'node:assert/strict';
import { indiaDate, makeSlug, normalizeTitle, normalizeKnownBrandNames, validateGeneratedArticle } from '../scripts/lib/validation.mjs';
import { extractPublishedDate, stripHtml } from '../scripts/lib/source-reader.mjs';
import { validateEditorialCoherence, validateCrossBlockDistinctness, getArticleContentForDisplay } from '../scripts/lib/editorial-quality.mjs';


test('editorial gate rejects a heading whose section discusses a different topic', () => {
  const article = { sections: [{ heading: 'Permissions को feature से मिलाएँ', paragraphs: ['Reviews और ratings पढ़ें तथा शिकायतों के उत्तर देखें।', 'Download count को अकेले भरोसे का प्रमाण न मानें।'] }] };
  assert.ok(validateEditorialCoherence(article).some((message) => message.includes('शीर्षक')));
});

test('editorial gate rejects a sentence repeated between intro and main section', () => {
  const repeated = 'यह वाक्य उदाहरण के रूप में बार-बार दोहराया गया है और पाठक को नई जानकारी नहीं देता।';
  const article = { intro: repeated, sections: [{ heading: 'विषय की जाँच करें', paragraphs: [repeated, 'यह अलग जानकारी वाला दूसरा पैराग्राफ है।'] }] };
  assert.ok(validateEditorialCoherence(article).some((message) => message.includes('दोहराया')));
});


test('editorial gate rejects the same takeaway repeated in key points, steps and section body', () => {
  const repeated = 'Android फोन में Battery usage स्क्रीन खोलकर सबसे अधिक खपत करने वाले app का समय और background activity जाँचें।';
  const article = {
    keyPoints: [repeated],
    steps: [{ title: 'Battery usage जाँचें', description: repeated }],
    sections: [{ heading: 'Battery usage का अर्थ समझें', paragraphs: [repeated, 'यह अलग जानकारी वाला दूसरा paragraph है जिसमें battery health और charging pattern का अंतर समझाया गया है।'] }],
  };
  const errors = validateCrossBlockDistinctness(article);
  assert.ok(errors.some((message) => message.includes('मुख्य बातें')));
  assert.ok(errors.some((message) => message.includes('Step')));
});


test('editorial gate rejects repeated information between intro, sections, FAQ and conclusion', () => {
  const repeated = 'Android Settings में Battery usage स्क्रीन खोलकर app का समय और background activity अलग-अलग देखें।';
  const article = {
    intro: `फोन की battery जल्दी घटने का कारण समझना जरूरी है। ${repeated}`,
    sections: [
      { heading: 'खपत कहाँ देखें', paragraphs: [repeated, 'यहाँ अलग जानकारी है जिसमें screen-on time और कमजोर mobile signal का असर समझाया गया है।'] },
      { heading: 'रिपोर्ट का अर्थ', paragraphs: ['कुल प्रतिशत को अकेले निर्णय का आधार न बनाएँ; चुनी गई अवधि और app के वास्तविक उपयोग का संदर्भ देखें।'] },
    ],
    faq: [{ question: 'क्या एक app को बंद कर दें?', answer: repeated }],
    conclusion: repeated,
  };
  const errors = validateCrossBlockDistinctness(article);
  assert.ok(errors.some((message) => message.includes('परिचय')));
  assert.ok(errors.some((message) => message.includes('FAQ')));
  assert.ok(errors.some((message) => message.includes('निष्कर्ष')));
});

test('legacy article presentation removes repeated sentences from later blocks', () => {
  const repeated = 'Android Settings में Battery usage स्क्रीन खोलकर app का समय और background activity अलग-अलग देखें।';
  const article = {
    intro: `फोन की battery जल्दी घटने का कारण समझना जरूरी है। ${repeated}`,
    steps: [
      { title: 'पहला अलग कदम', description: 'अपनी battery report की अवधि चुनें और आज तथा कल की समान अवधि की तुलना करें।' },
      { title: 'दूसरा अलग कदम', description: 'कमजोर mobile signal की जगह बदलकर देखें और परिणाम को उसी अवधि में दर्ज करें।' },
    ],
    sections: [
      { heading: 'खपत कहाँ देखें', paragraphs: [repeated, 'यहाँ अलग जानकारी है जिसमें screen-on time और कमजोर mobile signal का असर समझाया गया है।'] },
      { heading: 'रिपोर्ट का अर्थ', paragraphs: ['कुल प्रतिशत को अकेले निर्णय का आधार न बनाएँ; चुनी गई अवधि और app के वास्तविक उपयोग का संदर्भ देखें।'] },
    ],
    faq: [{ question: 'क्या एक app को बंद कर दें?', answer: `${repeated} पहले उसके वास्तविक उपयोग का कारण समझें।` }],
    conclusion: `${repeated} बदलाव के बाद वास्तविक काम करके देखें; केवल menu पर निर्भर न रहें। अगली जाँच में एक setting बदलकर उसका असर देखें।`,
  };
  const display = getArticleContentForDisplay(article);
  assert.equal(display.sections[0].paragraphs.some((text) => text.includes(repeated)), false);
  assert.equal(display.faq[0].answer.includes(repeated), false);
  assert.equal(display.conclusion.includes(repeated), false);
  assert.ok(display.conclusion.includes('अगली जाँच'));
  assert.doesNotMatch(display.conclusion, /केवल menu पर निर्भर न रहें|वास्तविक काम करके देखें/);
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



test('generated article validation enforces cross-block distinctness before queue approval', () => {
  const repeated = 'Android Settings में Battery usage स्क्रीन खोलकर app का समय और background activity अलग-अलग देखें।';
  const article = {
    publishable: true,
    title: 'Android फोन की battery खपत को समझने की व्यावहारिक गाइड',
    description: 'इस लेख में Android फोन की battery रिपोर्ट पढ़ने और app की खपत का कारण समझने के लिए उपयोगी तरीके दिए गए हैं।',
    intro: `फोन की battery जल्दी घटने का कारण समझना जरूरी है। ${repeated}`,
    keyPoints: [repeated],
    steps: [{ title: 'Battery usage जाँचें', description: repeated }],
    sections: [{ heading: 'Battery usage report समझें', paragraphs: [repeated, 'यह अलग जानकारी वाला paragraph है जिसमें screen-on time और signal quality का असर समझाया गया है।'] }],
    faq: [], conclusion: '', tags: [], sourceIndexes: [], slug: 'battery-report-guide',
  };
  const errors = validateGeneratedArticle(article, { category: { slug: 'mobile-tips' }, sources: [] });
  assert.ok(errors.some((message) => message.includes('मुख्य बातें')));
  assert.ok(errors.some((message) => message.includes('परिचय')));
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
