export const CATEGORIES = [
  {
    slug: 'mobile-apps',
    title: 'मोबाइल ऐप्स',
    shortTitle: 'Apps',
    description: 'Android, iOS, उपयोगी ऐप्स, प्रोडक्टिविटी और डिजिटल टूल्स की जानकारी।',
    visual: 'apps',
    keywords: ['android', 'app', 'application', 'ios', 'play store', 'mobile app'],
  },
  {
    slug: 'mobile-tips',
    title: 'मोबाइल टिप्स और ट्रिक्स',
    shortTitle: 'Mobile Tips',
    description: 'स्मार्टफोन सेटिंग, बैटरी, प्राइवेसी और रोजमर्रा की समस्याओं के आसान समाधान।',
    visual: 'mobile',
    keywords: ['android', 'smartphone', 'phone', 'mobile', 'battery', 'settings'],
  },
  {
    slug: 'pc-tips',
    title: 'PC टिप्स और ट्रिक्स',
    shortTitle: 'PC Tips',
    description: 'Windows, कंप्यूटर सुरक्षा, सॉफ्टवेयर और प्रोडक्टिविटी के व्यावहारिक गाइड।',
    visual: 'desktop',
    keywords: ['windows', 'pc', 'computer', 'laptop', 'software', 'desktop'],
  },
  {
    slug: 'technology',
    title: 'टेक्नोलॉजी समझें',
    shortTitle: 'Technology',
    description: 'क्लाउड, इंटरनेट, नेटवर्क और नई तकनीकों को सरल उदाहरणों से समझें।',
    visual: 'network',
    keywords: ['technology', 'cloud', 'internet', 'network', 'research', 'innovation'],
  },
  {
    slug: 'cyber-security',
    title: 'साइबर सुरक्षा',
    shortTitle: 'Security',
    description: 'ऑनलाइन सुरक्षा, डिजिटल धोखाधड़ी, पासवर्ड और प्राइवेसी से जुड़ी जानकारी।',
    visual: 'security',
    keywords: ['security', 'cyber', 'privacy', 'phishing', 'scam', 'malware'],
  },
  {
    slug: 'gadgets',
    title: 'गैजेट्स और रिव्यू',
    shortTitle: 'Gadgets',
    description: 'स्मार्टफोन, लैपटॉप, वियरेबल और तकनीकी उत्पादों की तथ्य-आधारित जानकारी।',
    visual: 'gadgets',
    keywords: ['device', 'gadget', 'smartphone', 'laptop', 'hardware', 'chip'],
  },
  {
    slug: 'internet-digital-services',
    title: 'इंटरनेट और डिजिटल सेवाएँ',
    shortTitle: 'Digital',
    description: 'ऑनलाइन सेवाओं, उपयोगी वेबसाइटों, क्लाउड और डिजिटल जीवन के गाइड।',
    visual: 'digital',
    keywords: ['internet', 'online', 'cloud', 'service', 'web', 'digital'],
  },
  {
    slug: 'ai-technology',
    title: 'AI और भविष्य की तकनीक',
    shortTitle: 'AI',
    description: 'आर्टिफिशियल इंटेलिजेंस, AI टूल्स, मशीन लर्निंग और भविष्य की तकनीक।',
    visual: 'ai',
    keywords: ['ai', 'artificial intelligence', 'machine learning', 'model', 'generative'],
  },
] as const;

export type CategorySlug = (typeof CATEGORIES)[number]['slug'];
export function getCategory(slug: string) {
  return CATEGORIES.find((category) => category.slug === slug);
}
