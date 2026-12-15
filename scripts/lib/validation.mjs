
const BRAND_REPLACEMENTS = [
  [/टेक\s*बिस|टेकबिस|TechBySS|Tech By SS/giu, 'TechBySS'],
  [/क्लाउड\s*फ्लेयर|क्लाउडफ्लेयर|क्लाउडफ्लेर/giu, 'Cloudflare'],
  [/जेमिनी/giu, 'Gemini'],
  [/गूगल/giu, 'Google'],
  [/माइक्रोसॉफ्ट/giu, 'Microsoft'],
  [/विंडोज/giu, 'Windows'],
  [/एंड्रॉयड|एंड्रॉइड/giu, 'Android'],
  [/सैमसंग/giu, 'Samsung'],
  [/एप्पल/giu, 'Apple'],
  [/ओपन\s*एआई|ओपनएआई/giu, 'OpenAI'],
  [/चैट\s*जीपीटी|चैटजीपीटी/giu, 'ChatGPT'],
  [/क्रोम/giu, 'Chrome'],
  [/फायरफॉक्स/giu, 'Firefox'],
];

export function normalizeKnownBrandNames(value) {
  if (typeof value === 'string') {
    return BRAND_REPLACEMENTS.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), value);
  }
  if (Array.isArray(value)) return value.map(normalizeKnownBrandNames);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeKnownBrandNames(item)]));
  }
  return value;
}

export function normalizeTitle(value = '') {
  return value.toLocaleLowerCase('hi-IN').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}

export function makeSlug(value = '') {
  return String(value).toLowerCase().normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '').slice(0, 70);
}

export function indiaDate(value = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(value);
  const get = (key) => parts.find((part) => part.type === key)?.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function validateGeneratedArticle(article, { category, sources, publishedTitleKeys = [] }) {
  const errors = [];
  if (!article || typeof article !== 'object') return ['AI उत्तर खाली या गलत प्रारूप में है।'];
  if (article.publishable !== true) errors.push(article.reason || 'AI ने लेख प्रकाशित करने योग्य नहीं बताया।');
  if (typeof article.title !== 'string' || article.title.trim().length < 18 || article.title.length > 150) errors.push('शीर्षक की लंबाई सही नहीं है।');
  if (typeof article.description !== 'string' || article.description.trim().length < 60 || article.description.length > 220) errors.push('विवरण की लंबाई सही नहीं है।');
  if (typeof article.intro !== 'string' || article.intro.trim().length < 300) errors.push('परिचय पर्याप्त विस्तृत नहीं है।');
  if (!Array.isArray(article.keyPoints) || article.keyPoints.length < 4) errors.push('कम-से-कम 4 मुख्य बिंदु जरूरी हैं।');
  if (!Array.isArray(article.sections) || article.sections.length < 5) errors.push('कम-से-कम 5 मुख्य सेक्शन जरूरी हैं।');
  else {
    const weakSection = article.sections.find((section) => !section.heading || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 || section.paragraphs.some((p) => typeof p !== 'string' || p.trim().length < 100));
    if (weakSection) errors.push('हर सेक्शन में कम-से-कम दो उपयोगी पैराग्राफ होने चाहिए।');
  }
  if (article.steps !== undefined && (!Array.isArray(article.steps) || (article.steps.length > 0 && article.steps.length < 2) || article.steps.length > 8 || article.steps.some((step) => !step || typeof step.title !== 'string' || typeof step.description !== 'string' || step.title.trim().length < 2 || step.description.trim().length < 12))) errors.push('प्रक्रिया के steps का प्रारूप सही नहीं है।');
  if (!Array.isArray(article.faq) || article.faq.length < 3) errors.push('कम-से-कम 3 FAQ जरूरी हैं।');
  if (typeof article.conclusion !== 'string' || article.conclusion.trim().length < 180) errors.push('निष्कर्ष पर्याप्त विस्तृत नहीं है।');
  if (!Array.isArray(article.tags) || article.tags.length < 3) errors.push('कम-से-कम 3 tags जरूरी हैं।');
  if (!Array.isArray(article.sourceIndexes) || article.sourceIndexes.length < 1) errors.push('स्रोत संदर्भ नहीं मिले।');
  else if (article.sourceIndexes.some((index) => !Number.isInteger(index) || index < 1 || index > sources.length)) errors.push('AI ने गलत source index दिया।');
  if (Array.isArray(sources) && Array.isArray(article.sections)) {
    const sourcePhrases = new Set();
    const sourceWords = sources.map((source) => String(source.text || '').toLocaleLowerCase('hi-IN').match(/[\p{L}\p{N}]+/gu) || []).flat();
    for (let i = 0; i <= sourceWords.length - 12; i += 1) sourcePhrases.add(sourceWords.slice(i, i + 12).join(' '));
    const copiedPhrase = article.sections.some((section) => (section.paragraphs || []).some((paragraph) => {
      const words = String(paragraph).toLocaleLowerCase('hi-IN').match(/[\p{L}\p{N}]+/gu) || [];
      for (let i = 0; i <= words.length - 12; i += 1) {
        if (sourcePhrases.has(words.slice(i, i + 12).join(' '))) return true;
      }
      return false;
    }));
    if (copiedPhrase) errors.push('लेख के किसी पैराग्राफ में स्रोत से लगातार 12 या अधिक शब्द मिलते हैं; दोबारा लिखना जरूरी है।');
  }
  const slug = makeSlug(article.slug);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 4) errors.push('URL slug सही नहीं है।');
  if (normalizeTitle(article.title) && publishedTitleKeys.includes(normalizeTitle(article.title))) errors.push('इसी शीर्षक का लेख पहले प्रकाशित हो चुका है।');
  if (!category?.slug) errors.push('श्रेणी कॉन्फ़िगरेशन नहीं मिला।');
  return errors;
}
