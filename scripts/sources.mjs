/**
 * भरोसेमंद publisher pages और public RSS/Atom feeds.
 * हर index और article URL पर live robots.txt जाँच होती है; disallowed या unavailable
 * नियमों को bypass नहीं किया जाता। स्रोतों का क्रम हर run में rotate होता है।
 */
export const CATEGORY_SOURCES = [
  {
    slug: 'mobile-apps',
    title: 'मोबाइल ऐप्स',
    visual: 'apps',
    sources: [
      { publisher: 'Telegram Blog', indexUrl: 'https://telegram.org/blog/', allowHosts: ['telegram.org'] },
      { publisher: 'Signal Blog', indexUrl: 'https://signal.org/blog/', allowHosts: ['signal.org'] },
      { publisher: 'Google Android', indexUrl: 'https://blog.google/products/android/rss/', type: 'feed', allowHosts: ['blog.google'] },
      { publisher: '9to5Google Android', indexUrl: 'https://9to5google.com/guides/android/feed/', type: 'feed', allowHosts: ['9to5google.com'] },
      { publisher: 'Meta Newsroom', indexUrl: 'https://about.fb.com/news/', allowHosts: ['about.fb.com'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
    ],
    // Evergreen official help pages let the category publish app explainers/guides
    // even on days when the news feeds contain only developer announcements.
    // Play Store URLs are links for readers only; they are never scraped for ratings/reviews.
    appGuides: [
      { appName: 'WhatsApp', packageName: 'com.whatsapp', publisher: 'WhatsApp Help Center', indexUrl: 'https://faq.whatsapp.com/', allowHosts: ['faq.whatsapp.com'] },
      { appName: 'Telegram', packageName: 'org.telegram.messenger', publisher: 'Telegram FAQ', indexUrl: 'https://telegram.org/faq', allowHosts: ['telegram.org'] },
      { appName: 'Signal', packageName: 'org.thoughtcrime.securesms', publisher: 'Signal Support', indexUrl: 'https://support.signal.org/hc/en-us', allowHosts: ['support.signal.org'] },
      { appName: 'Google Maps', packageName: 'com.google.android.apps.maps', publisher: 'Google Maps Help', indexUrl: 'https://support.google.com/maps/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Google Photos', packageName: 'com.google.android.apps.photos', publisher: 'Google Photos Help', indexUrl: 'https://support.google.com/photos/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Gmail', packageName: 'com.google.android.gm', publisher: 'Gmail Help', indexUrl: 'https://support.google.com/mail/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Google Drive', packageName: 'com.google.android.apps.docs', publisher: 'Google Drive Help', indexUrl: 'https://support.google.com/drive/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Google Chrome', packageName: 'com.android.chrome', publisher: 'Chrome Help', indexUrl: 'https://support.google.com/chrome/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Google Messages', packageName: 'com.google.android.apps.messaging', publisher: 'Google Messages Help', indexUrl: 'https://support.google.com/messages/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Files by Google', packageName: 'com.google.android.apps.nbu.files', publisher: 'Files by Google Help', indexUrl: 'https://support.google.com/files/?hl=en', allowHosts: ['support.google.com'] },
      { appName: 'Microsoft Outlook', packageName: 'com.microsoft.office.outlook', publisher: 'Microsoft Outlook Support', indexUrl: 'https://support.microsoft.com/en-us/outlook', allowHosts: ['support.microsoft.com'] },
      { appName: 'Firefox for Android', packageName: 'org.mozilla.firefox', publisher: 'Mozilla Support', indexUrl: 'https://support.mozilla.org/en-US/products/firefox', allowHosts: ['support.mozilla.org'] },
      { appName: 'Instagram', packageName: 'com.instagram.android', publisher: 'Instagram Help Center', indexUrl: 'https://help.instagram.com/', allowHosts: ['help.instagram.com'] },
      { appName: 'Snapchat', packageName: 'com.snapchat.android', publisher: 'Snapchat Support', indexUrl: 'https://help.snapchat.com/hc/en-us', allowHosts: ['help.snapchat.com'] },
    ],
  },
  {
    slug: 'mobile-tips',
    title: 'मोबाइल टिप्स और ट्रिक्स',
    visual: 'mobile',
    sources: [
      { publisher: 'Google Android', indexUrl: 'https://blog.google/products/android/rss/', type: 'feed', allowHosts: ['blog.google'] },
      { publisher: 'Google Chrome', indexUrl: 'https://blog.google/products-and-platforms/products/chrome/rss/', type: 'feed', allowHosts: ['blog.google'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
      { publisher: '9to5Google Android', indexUrl: 'https://9to5google.com/guides/android/feed/', type: 'feed', allowHosts: ['9to5google.com'] },
      { publisher: 'How-To Geek', indexUrl: 'https://www.howtogeek.com/feed/', type: 'feed', allowHosts: ['www.howtogeek.com', 'howtogeek.com'] },
      { publisher: 'MakeUseOf', indexUrl: 'https://www.makeuseof.com/feed/', type: 'feed', allowHosts: ['www.makeuseof.com', 'makeuseof.com'] },
    ],
  },
  {
    slug: 'pc-tips',
    title: 'PC टिप्स और ट्रिक्स',
    visual: 'desktop',
    sources: [
      { publisher: 'Windows Experience Blog', indexUrl: 'https://blogs.windows.com/windowsexperience/', allowHosts: ['blogs.windows.com'] },
      { publisher: 'How-To Geek Windows', indexUrl: 'https://www.howtogeek.com/feed/category/windows/', type: 'feed', allowHosts: ['www.howtogeek.com', 'howtogeek.com'] },
      { publisher: 'MakeUseOf', indexUrl: 'https://www.makeuseof.com/feed/', type: 'feed', allowHosts: ['www.makeuseof.com', 'makeuseof.com'] },
      { publisher: 'Mozilla', indexUrl: 'https://blog.mozilla.org/en/', allowHosts: ['blog.mozilla.org'] },
      { publisher: 'Windows Latest', indexUrl: 'https://www.windowslatest.com/feed/', type: 'feed', allowHosts: ['www.windowslatest.com', 'windowslatest.com'] },
      { publisher: 'BleepingComputer', indexUrl: 'https://www.bleepingcomputer.com/feed/', type: 'feed', allowHosts: ['www.bleepingcomputer.com', 'bleepingcomputer.com'] },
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
      { publisher: 'GitHub Blog', indexUrl: 'https://github.blog/', allowHosts: ['github.blog'] },
      { publisher: 'TechCrunch', indexUrl: 'https://techcrunch.com/feed/', type: 'feed', allowHosts: ['techcrunch.com'] },
      { publisher: 'The Register', indexUrl: 'https://www.theregister.com/headlines.atom', type: 'feed', allowHosts: ['www.theregister.com', 'theregister.com'] },
    ],
  },
  {
    slug: 'cyber-security',
    title: 'साइबर सुरक्षा',
    visual: 'security',
    sources: [
      { publisher: 'Cloudflare Security', indexUrl: 'https://blog.cloudflare.com/tag/security/', allowHosts: ['blog.cloudflare.com'] },
      { publisher: 'Cisco Talos', indexUrl: 'https://blog.talosintelligence.com/rss/', type: 'feed', allowHosts: ['blog.talosintelligence.com'] },
      { publisher: 'Google Cloud Threat Intelligence', indexUrl: 'https://cloudblog.withgoogle.com/topics/threat-intelligence/rss/', type: 'feed', allowHosts: ['cloudblog.withgoogle.com'] },
      { publisher: 'Unit 42', indexUrl: 'https://unit42.paloaltonetworks.com/feed/', type: 'feed', allowHosts: ['unit42.paloaltonetworks.com'] },
      { publisher: 'SANS Internet Storm Center', indexUrl: 'https://isc.sans.edu/rssfeed_full.xml', type: 'feed', allowHosts: ['isc.sans.edu'] },
      { publisher: 'AWS Security Blog', indexUrl: 'https://aws.amazon.com/blogs/security/feed/', type: 'feed', allowHosts: ['aws.amazon.com'] },
    ],
  },
  {
    slug: 'gadgets',
    title: 'गैजेट्स और रिव्यू',
    visual: 'gadgets',
    sources: [
      { publisher: 'Notebookcheck', indexUrl: 'https://www.notebookcheck.net/News.152.0.html', allowHosts: ['www.notebookcheck.net', 'notebookcheck.net'] },
      { publisher: 'GSMArena', indexUrl: 'https://www.gsmarena.com/rss-news-reviews.php3', type: 'feed', allowHosts: ['www.gsmarena.com', 'gsmarena.com'] },
      { publisher: 'PhoneArena', indexUrl: 'https://www.phonearena.com/feed/news', type: 'feed', allowHosts: ['www.phonearena.com', 'phonearena.com'] },
      { publisher: '9to5Google', indexUrl: 'https://9to5google.com/feed/', type: 'feed', allowHosts: ['9to5google.com'] },
      { publisher: 'The Verge', indexUrl: 'https://www.theverge.com/rss/index.xml', type: 'feed', allowHosts: ['www.theverge.com', 'theverge.com'] },
      { publisher: 'TechSpot', indexUrl: 'https://www.techspot.com/backend.xml', type: 'feed', allowHosts: ['www.techspot.com', 'techspot.com'] },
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
      { publisher: 'GitHub Blog', indexUrl: 'https://github.blog/', allowHosts: ['github.blog'] },
      { publisher: 'Google Cloud Blog', indexUrl: 'https://cloud.google.com/blog', allowHosts: ['cloud.google.com'] },
      { publisher: 'The Register', indexUrl: 'https://www.theregister.com/headlines.atom', type: 'feed', allowHosts: ['www.theregister.com', 'theregister.com'] },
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

// हर श्रेणी के अधिकतम छह publishers scan होंगे; blocked स्रोत की जगह rotation में अगला स्रोत भी आएगा।
export const MAX_SOURCE_PUBLISHERS_TO_SCAN_PER_CATEGORY = 6;
export const MAX_SOURCE_ARTICLES_PER_GEMINI = 3;
export const MAX_APP_GUIDE_PUBLISHERS_TO_SCAN = 6;
export const APP_GUIDE_ROTATION_STEP = 3;
export const SOURCE_ROTATION_STEP = 3;

export const MAX_POSTS_PER_DAY = 2;
// तीन scheduled runs में साझा budget: प्रति run अधिकतम एक पोस्ट और तीन Gemini HTTP attempts.
export const MAX_POSTS_PER_RUN = 1;
export const MAX_AI_ATTEMPTS_PER_RUN = 3;
// किसी एक category को run के सभी attempts खर्च नहीं करने देना.
export const MAX_AI_ATTEMPTS_PER_CATEGORY = 2;
export const MAX_AI_ATTEMPTS_PER_DAY = 9;
export const MAX_CATEGORY_CHECKS_PER_DAY = CATEGORY_SOURCES.length;
