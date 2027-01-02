import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GEMINI_MODEL, generateArticle } from '../scripts/lib/gemini.mjs';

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

test('a model-specific free-tier 429 is retryable so the fallback model can be attempted', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'Quota exceeded for metric generate_content_free_tier_requests per day.' } }), { status: 429 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.quotaBlocked, false);
      assert.equal(error.modelQuotaBlocked, true);
      assert.equal(error.retryable, true);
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
    await generateArticle({ ...request, qualityFeedback: ['कम-से-कम 6 विषय-विशेष मुख्य सेक्शन जरूरी हैं।'] });
    const prompt = sentBody.contents[0].parts[0].text;
    assert.match(prompt, /श्रेणी-संगति की अनिवार्य जाँच/);
    assert.match(prompt, /6 अलग, विषय-विशेष sections अनिवार्य हैं/);
    assert.match(prompt, /हर paragraph कम-से-कम 220 अक्षरों का हो/);
    assert.match(prompt, /1,500–1,900 शब्दों का हो/);
    assert.match(prompt, /1,500–1,900 शब्दों का हो/);
    assert.doesNotMatch(prompt, /keyPoints/);
    assert.equal(sentBody.generationConfig.maxOutputTokens, 18000);
  } finally {
    globalThis.fetch = originalFetch;
  }
});


test('project-wide spend-cap 429 stops refill instead of consuming fallback attempts', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'Project spend cap exceeded for this billing account.' } }), { status: 429 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.quotaBlocked, true);
      assert.equal(error.modelQuotaBlocked, false);
      assert.equal(error.retryable, false);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('project/API key access errors block the refill run rather than being treated as a model quota', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ error: { message: 'API key not valid' } }), { status: 403 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.quotaBlocked, true);
      assert.equal(error.modelQuotaBlocked, false);
      assert.equal(error.retryable, false);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('malformed Gemini JSON is marked retryable so the fallback model can try', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({
    candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'यह JSON नहीं है और इसमें object नहीं है।' }] } }],
  }), { status: 200 });
  try {
    await assert.rejects(generateArticle(request), (error) => {
      assert.equal(error.retryable, true);
      assert.equal(error.sourceConsumed, true);
      assert.match(error.message, /finishReason: STOP/);
      return true;
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});
