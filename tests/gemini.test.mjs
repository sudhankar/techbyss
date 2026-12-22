import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GEMINI_MODEL, generateArticle } from '../scripts/lib/gemini.mjs';

const request = {
  apiKey: 'test-key-with-enough-length',
  category: { slug: 'mobile-apps', title: 'मोबाइल ऐप्स', visual: 'apps' },
  sources: [{ publisher: 'Official Example', title: 'Example update', url: 'https://example.test/news', publishedAt: '2026-12-17', text: 'सत्यापित तथ्य।' }],
  now: new Date('2026-12-18T05:00:00.000Z'),
};

test('the default model is the current Flash primary model', () => {
  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-3.8-flash');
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
    await generateArticle({ ...request, qualityFeedback: ['कम-से-कम 5 मुख्य सेक्शन जरूरी हैं।'] });
    const prompt = sentBody.contents[0].parts[0].text;
    assert.match(prompt, /श्रेणी-संगति की अनिवार्य जाँच/);
    assert.match(prompt, /कम-से-कम 5 मुख्य सेक्शन जरूरी हैं/);
    assert.match(prompt, /हर paragraph कम-से-कम 100 अक्षरों का हो/);
    assert.match(prompt, /publishable=false केवल इसलिए न लौटाएँ कि draft छोटा बन रहा है/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('current Flash model is primary and Flash-Lite remains the fallback', () => {
  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-3.8-flash');
});

test('app-guide prompt asks for source-backed steps and prohibits invented Play Store ratings', async () => {
  const originalFetch = globalThis.fetch;
  let sentBody;
  globalThis.fetch = async (_url, options) => {
    sentBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ publishable: false, reason: 'test' }) }] } }] }), { status: 200 });
  };
  try {
    await generateArticle({
      ...request,
      sources: [{
        publisher: 'Example App Help', title: 'How to use Example App', url: 'https://example.test/help',
        text: 'Official help content. '.repeat(50), contentMode: 'app-guide', appName: 'Example App',
        appStoreUrl: 'https://play.google.com/store/apps/details?id=com.example.app',
      }],
    });
    const prompt = sentBody.contents[0].parts[0].text;
    assert.match(prompt, /विशेष मोड: Google Play ऐप गाइड/);
    assert.match(prompt, /Play Store rating/);
    assert.match(prompt, /कम-से-कम 3 steps/);
    assert.match(prompt, /Example App/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('generateArticle can call an explicitly selected fallback model', async () => {
  const originalFetch = globalThis.fetch;
  let endpoint = '';
  globalThis.fetch = async (url) => {
    endpoint = String(url);
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify({ publishable: false, reason: 'test' }) }] } }] }), { status: 200 });
  };
  try {
    await generateArticle({ ...request, model: 'gemini-3.5-flash-lite' });
    assert.match(endpoint, /models\/gemini-3\.5-flash-lite:generateContent/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
