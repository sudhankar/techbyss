import test from 'node:test';
import assert from 'node:assert/strict';
import { countVisibleArticleWords, readingTimeForArticle } from '../scripts/lib/article-metrics.mjs';

test('visible word count excludes hidden key points and reading time follows visible article words', () => {
  const article = {
    intro: Array.from({ length: 120 }, () => 'परिचय').join(' '),
    sections: [{ heading: 'विषय', paragraphs: [Array.from({ length: 500 }, () => 'व्याख्या').join(' ')] }],
    steps: [{ title: 'चरण', description: Array.from({ length: 300 }, () => 'निर्देश').join(' ') }],
    faq: [{ question: 'प्रश्न?', answer: Array.from({ length: 300 }, () => 'उत्तर').join(' ') }],
    conclusion: Array.from({ length: 100 }, () => 'निष्कर्ष').join(' '),
    keyPoints: Array.from({ length: 5 }, () => 'छिपा हुआ बिंदु'),
  };
  assert.equal(countVisibleArticleWords(article), 1323);
  assert.equal(readingTimeForArticle(article), 7);
});

test('very short articles never get a misleading four-minute minimum reading time', () => {
  assert.equal(readingTimeForArticle({ intro: 'छोटा लेख', sections: [] }), 5);
});
