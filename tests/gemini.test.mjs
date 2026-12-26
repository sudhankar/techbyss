import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GEMINI_MODEL, generateArticle, parseGeminiJsonResponse } from '../scripts/lib/gemini.mjs';

const request = {
  apiKey: 'test-key-with-enough-length',
  category: { slug: 'mobile-apps', title: 'मोबाइल ऐप्स', visual: 'apps' },
  sources: [{ publisher: 'Official Example', title: 'Example update', url: 'https://example.test/news', publishedAt: '2026-12-17', text: 'सत्यापित तथ्य।' }],
  now: new Date('2026-12-18T05:00:00.000Z'),
};

test('the default model is the free-tier-first Flash-Lite model', () => {
  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-3.5-flash-lite');
});

test('HTTP 503 is marked retryable but does not consume a source or block the day', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'This model is currently experiencing high demand. Please try again later.' } }), { status: 503 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.retryable, true);
      assert.equal(error.sourceConsumed, false);
      assert.equal(error.quotaBlocked, false);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('a daily free-tier quota response blocks further attempts for that India date', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'Quota exceeded for metric generate_content_free_tier_requests per day.' } }), { status: 429 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.quotaBlocked, true);
      assert.equal(error.retryable, false);
      assert.equal(error.sourceConsumed, false);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('quality feedback and strict category relevance are included in the retry prompt', async () => {
  const originalFetch = globalThis.fetch;
  let sentBody;
  globalThis.fetch = async (_url, options) => {
    sentBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ publishable: false, reason: 'स्रोत उपयुक्त नहीं' }) }] } }] }), { status: 200 });
  };
  try {
    await generateArticle({ ...request, qualityFeedback: ['कम-से-कम 4 मुख्य सेक्शन जरूरी हैं।'] });
    const prompt = sentBody.contents[0].parts[0].text;
    assert.match(prompt, /श्रेणी-संगति की अनिवार्य जाँच/);
    assert.match(prompt, /कम-से-कम 4 मुख्य सेक्शन जरूरी हैं/);
    assert.match(prompt, /हर paragraph कम-से-कम 100 अक्षरों का हो/);
    assert.match(prompt, /publishable=false केवल इसलिए न लौटाएँ कि draft छोटा बन रहा है/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('Gemini JSON parser accepts fenced and prefaced JSON objects without accepting broken data', () => {
  assert.deepEqual(parseGeminiJsonResponse('```json\n{\"publishable\":false,\"reason\":\"not relevant\"}\n```'), { publishable: false, reason: 'not relevant' });
  assert.deepEqual(parseGeminiJsonResponse('यह रहा JSON: {\"publishable\":true,\"title\":\"उदाहरण\"} धन्यवाद'), { publishable: true, title: 'उदाहरण' });
  assert.throws(() => parseGeminiJsonResponse('{\"publishable\": true'), (error) => error.retryable === true && error.parseFailure === true);
});
