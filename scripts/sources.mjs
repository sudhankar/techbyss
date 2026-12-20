/**
 * आधिकारिक/विश्वसनीय HTML और RSS/Atom index sources।
 * robots.txt अनुमति न होने पर स्रोत को छोड़ दिया जाता है। हर category में स्रोतों का क्रम
 * अलग-अलग runs में rotate होता है ताकि एक ही publisher पर निर्भरता न रहे।
 */
export const CATEGORY_SOURCES = [
  {
    slug: 'mobile-apps',
    title: 'मोबाइल ऐप्स',
    visual: 'apps',
    sources: [
      { publisher: 'Android Developers', indexUrl: 'https://developer.android.com/static/blog/atom.xml', type: 'feed', allowHosts: ['developer.android.com'] },
      { publisher: 'Apple Developer News', indexUrl: 'https://developer.apple.com/news/rss/', type: 'feed', allowHosts: ['developer.apple.com'] },
      { publisher: 'Google Play News', indexUrl: 'https://blog.google/products-and-platforms/platforms/google-play/rss/', type: 'feed', allowHosts: ['blog.google'] },
      { publisher: 'WhatsApp Blog', indexUrl: 'https://blog.whatsapp.com/', allowHosts: ['blog.whatsapp.com'] },
      { publisher: 'Telegram Blog', indexUrl: 'https://telegram.org/blog/', allowHosts: ['telegram.org'] },
      { publisher: 'Signal Blog', indexUrl: 'https://signal.org/blog/', allowHosts: ['signal.org'] },
    ],
  },
  {
    slug: 'mobile-tips',
    title: 'मोबाइल टिप्स और ट्रिक्स',
    visual: 'mobile',
    sources: [
      { publisher: 'Android Developers', indexUrl: 'https://developer.android.com/blog', allowHosts: ['developer.android.com'] },
      { publisher: 'Google Android', indexUrl: 'https://blog.google/products/android/', allowHosts: ['blog.google'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
      { publisher: 'Android Authority', indexUrl: 'https://www.androidauthority.com/', allowHosts: ['www.androidauthority.com', 'androidauthority.com'] },
      { publisher: 'TechRadar Phones', indexUrl: 'https://www.techradar.com/phones', allowHosts: ['www.techradar.com', 'techradar.com'] },
    ],
  },
  {
    slug: 'pc-tips',
    title: 'PC टिप्स और ट्रिक्स',
    visual: 'desktop',
    sources: [
      { publisher: 'Windows Experience Blog', indexUrl: 'https://blogs.windows.com/windowsexperience/', allowHosts: ['blogs.windows.com'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
      { publisher: 'Windows Central', indexUrl: 'https://www.windowscentral.com/', allowHosts: ['www.windowscentral.com', 'windowscentral.com'] },
      { publisher: 'PCWorld How-To', indexUrl: 'https://www.pcworld.com/howto', allowHosts: ['www.pcworld.com', 'pcworld.com'] },
    ],
  },
  {
    slug: 'technology',
    title: 'टेक्नोलॉजी समझें',
    visual: 'network',
    sources: [
      { publisher: 'Google Technology', indexUrl: 'https://blog.google/technology/', allowHosts: ['blog.google'] },
      { publisher: 'Cloudflare Blog', indexUrl: 'https://blog.cloudflare.com/', allowHosts: ['blog.cloudflare.com'] },
      { publisher: 'AWS News Blog', indexUrl: 'https://aws.amazon.com/blogs/aws/', allowHosts: ['aws.amazon.com'] },
      { publisher: 'GitHub Blog', indexUrl: 'https://blog.github.com/', allowHosts: ['blog.github.com', 'github.blog'] },
      { publisher: 'NVIDIA Blog', indexUrl: 'https://blogs.nvidia.com/', allowHosts: ['blogs.nvidia.com'] },
    ],
  },
  {
    slug: 'cyber-security',
    title: 'साइबर सुरक्षा',
    visual: 'security',
    sources: [
      { publisher: 'CISA Cybersecurity Advisories', indexUrl: 'https://www.cisa.gov/news-events/cybersecurity-advisories', allowHosts: ['www.cisa.gov', 'cisa.gov'] },
      { publisher: 'Cloudflare Security', indexUrl: 'https://blog.cloudflare.com/tag/security/', allowHosts: ['blog.cloudflare.com'] },
      { publisher: 'Microsoft Security Blog', indexUrl: 'https://www.microsoft.com/en-us/security/blog/', allowHosts: ['www.microsoft.com', 'microsoft.com'] },
      { publisher: 'Cisco Talos', indexUrl: 'https://blog.talosintelligence.com/', allowHosts: ['blog.talosintelligence.com'] },
      { publisher: 'Google Cloud Threat Intelligence', indexUrl: 'https://cloud.google.com/blog/topics/threat-intelligence', allowHosts: ['cloud.google.com'] },
      { publisher: 'BleepingComputer Security', indexUrl: 'https://www.bleepingcomputer.com/news/security/', allowHosts: ['www.bleepingcomputer.com', 'bleepingcomputer.com'] },
    ],
  },
  {
    slug: 'gadgets',
    title: 'गैजेट्स और रिव्यू',
    visual: 'gadgets',
    sources: [
      { publisher: 'Apple Newsroom', indexUrl: 'https://www.apple.com/newsroom/', allowHosts: ['www.apple.com', 'apple.com'] },
      { publisher: 'Samsung Global Newsroom', indexUrl: 'https://news.samsung.com/global/', allowHosts: ['news.samsung.com'] },
      { publisher: "Tom's Hardware", indexUrl: 'https://www.tomshardware.com/news', allowHosts: ['www.tomshardware.com', 'tomshardware.com'] },
      { publisher: 'Notebookcheck', indexUrl: 'https://www.notebookcheck.net/News.152.0.html', allowHosts: ['www.notebookcheck.net', 'notebookcheck.net'] },
      { publisher: 'TechRadar', indexUrl: 'https://www.techradar.com/phones', allowHosts: ['www.techradar.com', 'techradar.com'] },
    ],
  },
  {
    slug: 'internet-digital-services',
    title: 'इंटरनेट और डिजिटल सेवाएँ',
    visual: 'digital',
    sources: [
      { publisher: 'Cloudflare Blog', indexUrl: 'https://blog.cloudflare.com/', allowHosts: ['blog.cloudflare.com'] },
      { publisher: 'Google Products', indexUrl: 'https://blog.google/products/', allowHosts: ['blog.google'] },
      { publisher: 'AWS News Blog', indexUrl: 'https://aws.amazon.com/blogs/aws/', allowHosts: ['aws.amazon.com'] },
      { publisher: 'GitHub Blog', indexUrl: 'https://blog.github.com/', allowHosts: ['blog.github.com', 'github.blog'] },
      { publisher: 'Google Cloud Blog', indexUrl: 'https://cloud.google.com/blog', allowHosts: ['cloud.google.com'] },
    ],
  },
  {
    slug: 'ai-technology',
    title: 'AI और भविष्य की तकनीक',
    visual: 'ai',
    sources: [
      { publisher: 'Google AI', indexUrl: 'https://blog.google/technology/ai/', allowHosts: ['blog.google'] },
      { publisher: 'OpenAI News', indexUrl: 'https://openai.com/news/', allowHosts: ['openai.com', 'www.openai.com'] },
      { publisher: 'Anthropic News', indexUrl: 'https://www.anthropic.com/news', allowHosts: ['www.anthropic.com', 'anthropic.com'] },
      { publisher: 'Google DeepMind', indexUrl: 'https://deepmind.google/blog/', allowHosts: ['deepmind.google'] },
      { publisher: 'Meta AI', indexUrl: 'https://ai.meta.com/blog/', allowHosts: ['ai.meta.com'] },
      { publisher: 'Hugging Face Blog', indexUrl: 'https://huggingface.co/blog', allowHosts: ['huggingface.co'] },
    ],
  },
];

// Free-tier सुरक्षा: हर category में सीमित HTML/RSS publishers scan होते हैं और Gemini को अधिकतम 3 source articles मिलते हैं।
export const MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY = 4;
export const MAX_SOURCE_ARTICLES_PER_GEMINI = 3;
export const SOURCE_ROTATION_STEP = 3;

export const MAX_POSTS_PER_DAY = 2;
// हर scheduled run में अधिकतम 1 लेख और 3 API प्रयास; तीन daily slots मिलकर 9 प्रयास तक दे सकते हैं।
export const MAX_POSTS_PER_RUN = 1;
export const MAX_AI_ATTEMPTS_PER_RUN = 3;
// किसी एक category को run के सभी attempts खर्च करने से रोकें।
export const MAX_AI_ATTEMPTS_PER_CATEGORY = 2;
export const MAX_AI_ATTEMPTS_PER_DAY = 9;
export const MAX_CATEGORY_CHECKS_PER_DAY = CATEGORY_SOURCES.length;
