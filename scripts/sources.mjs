/**
 * आधिकारिक HTML पेजों की सूची। यह स्क्रिप्ट RSS/Atom/iframe नहीं पढ़ती।
 * वेबसाइट की robots.txt अनुमति न होने पर स्रोत छोड़ दिया जाता है।
 */
export const CATEGORY_SOURCES = [
  {
    slug: 'mobile-apps',
    title: 'मोबाइल ऐप्स',
    visual: 'apps',
    sources: [
      { publisher: 'Android Developers', indexUrl: 'https://android-developers.googleblog.com/', allowHosts: ['android-developers.googleblog.com'] },
      { publisher: 'Google Play', indexUrl: 'https://blog.google/products/google-play/', allowHosts: ['blog.google'] },
    ],
  },
  {
    slug: 'mobile-tips',
    title: 'मोबाइल टिप्स और ट्रिक्स',
    visual: 'mobile',
    sources: [
      { publisher: 'Android Help', indexUrl: 'https://support.google.com/android/?hl=en', allowHosts: ['support.google.com'] },
      { publisher: 'Android Developers', indexUrl: 'https://developer.android.com/blog', allowHosts: ['developer.android.com'] },
    ],
  },
  {
    slug: 'pc-tips',
    title: 'PC टिप्स और ट्रिक्स',
    visual: 'desktop',
    sources: [
      { publisher: 'Windows Blogs', indexUrl: 'https://blogs.windows.com/', allowHosts: ['blogs.windows.com'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
    ],
  },
  {
    slug: 'technology',
    title: 'टेक्नोलॉजी समझें',
    visual: 'network',
    sources: [
      { publisher: 'Google Technology', indexUrl: 'https://blog.google/technology/', allowHosts: ['blog.google'] },
      { publisher: 'Cloudflare Blog', indexUrl: 'https://blog.cloudflare.com/', allowHosts: ['blog.cloudflare.com'] },
    ],
  },
  {
    slug: 'cyber-security',
    title: 'साइबर सुरक्षा',
    visual: 'security',
    sources: [
      { publisher: 'CISA', indexUrl: 'https://www.cisa.gov/news-events/cybersecurity-advisories', allowHosts: ['www.cisa.gov', 'cisa.gov'] },
      { publisher: 'Cloudflare Security', indexUrl: 'https://blog.cloudflare.com/tag/security/', allowHosts: ['blog.cloudflare.com'] },
    ],
  },
  {
    slug: 'gadgets',
    title: 'गैजेट्स और रिव्यू',
    visual: 'gadgets',
    sources: [
      { publisher: 'Apple Newsroom', indexUrl: 'https://www.apple.com/newsroom/', allowHosts: ['www.apple.com', 'apple.com'] },
      { publisher: 'Samsung Newsroom', indexUrl: 'https://news.samsung.com/global/', allowHosts: ['news.samsung.com'] },
    ],
  },
  {
    slug: 'internet-digital-services',
    title: 'इंटरनेट और डिजिटल सेवाएँ',
    visual: 'digital',
    sources: [
      { publisher: 'Cloudflare Blog', indexUrl: 'https://blog.cloudflare.com/', allowHosts: ['blog.cloudflare.com'] },
      { publisher: 'Google Products', indexUrl: 'https://blog.google/products/', allowHosts: ['blog.google'] },
    ],
  },
  {
    slug: 'ai-technology',
    title: 'AI और भविष्य की तकनीक',
    visual: 'ai',
    sources: [
      { publisher: 'Google AI', indexUrl: 'https://blog.google/technology/ai/', allowHosts: ['blog.google'] },
      { publisher: 'OpenAI News', indexUrl: 'https://openai.com/news/', allowHosts: ['openai.com', 'www.openai.com'] },
    ],
  },
];

export const MAX_POSTS_PER_DAY = 2;
export const MAX_AI_ATTEMPTS_PER_DAY = 4;
export const MAX_CATEGORY_CHECKS_PER_DAY = CATEGORY_SOURCES.length;
