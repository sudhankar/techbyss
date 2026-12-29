import { validateEditorialCoherence, validateGeneratedEditorialPatterns } from './editorial-quality.mjs';
import { shouldRenderSteps } from '../../src/lib/article-presentation.mjs';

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

function articleTextForOriginalityCheck(article) {
  const values = [
    article.title,
    article.description,
    article.intro,
    ...(Array.isArray(article.keyPoints) ? article.keyPoints : []),
    ...(Array.isArray(article.steps) ? article.steps.flatMap((step) => [step?.title, step?.description]) : []),
    ...(Array.isArray(article.sections) ? article.sections.flatMap((section) => [
      section?.heading,
      ...(Array.isArray(section?.paragraphs) ? section.paragraphs : []),
      ...(Array.isArray(section?.bullets) ? section.bullets : []),
      section?.note,
    ]) : []),
    ...(Array.isArray(article.faq) ? article.faq.flatMap((item) => [item?.question, item?.answer]) : []),
    article.conclusion,
    ...(Array.isArray(article.tags) ? article.tags : []),
  ];
  return values.filter((value) => typeof value === 'string' && value.trim());
}

function tokenizeForCopyCheck(value) {
  return String(value || '')
    .normalize('NFKC')
    .toLocaleLowerCase('hi-IN')
    .match(/[\p{L}\p{N}]+/gu) || [];
}

function containsLongVerbatimOverlap(articleTexts, sources, minWords = 12) {
  // Keep article fields and source articles separate to avoid boundary-based false matches.
  const articleWordLists = (articleTexts || []).map(tokenizeForCopyCheck);
  for (const source of sources || []) {
    const sourceWords = tokenizeForCopyCheck(source?.text);
    if (sourceWords.length < minWords) continue;
    const sourcePhrases = new Set();
    for (let i = 0; i <= sourceWords.length - minWords; i += 1) {
      sourcePhrases.add(sourceWords.slice(i, i + minWords).join(' '));
    }
    for (const articleWords of articleWordLists) {
      for (let i = 0; i <= articleWords.length - minWords; i += 1) {
        if (sourcePhrases.has(articleWords.slice(i, i + minWords).join(' '))) return true;
      }
    }
  }
  return false;
}

function countArticleWords(article) {
  const values = [
    article?.intro,
    ...(Array.isArray(article?.sections) ? article.sections.flatMap((section) => [section?.heading, ...(section?.paragraphs || []), ...(section?.bullets || [])]) : []),
    ...(shouldRenderSteps(article) && Array.isArray(article?.steps) ? article.steps.flatMap((step) => [step?.title, step?.description]) : []),
    ...(Array.isArray(article?.faq) ? article.faq.flatMap((item) => [item?.question, item?.answer]) : []),
    article?.conclusion,
  ];
  return values.reduce((sum, value) => sum + (String(value || '').match(/[\p{L}\p{N}]+/gu) || []).length, 0);
}

export function validateGeneratedArticle(article, { category, sources, publishedTitleKeys = [] }) {
  const errors = [];
  if (!article || typeof article !== 'object') return ['AI उत्तर खाली या गलत प्रारूप में है।'];
  errors.push(...validateEditorialCoherence(article));
  errors.push(...validateGeneratedEditorialPatterns(article));
  if (article.publishable === false) return [String(article.reason || 'AI ने उपलब्ध स्रोतों को इस श्रेणी के लिए अनुपयुक्त बताया।').slice(0, 500)];
  if (article.publishable !== true) errors.push('AI ने publishable=true नहीं लौटाया।');
  if (typeof article.title !== 'string' || article.title.trim().length < 18 || article.title.length > 150) errors.push('शीर्षक की लंबाई सही नहीं है।');
  if (typeof article.description !== 'string' || article.description.trim().length < 120 || article.description.length > 220) errors.push('विवरण 120–220 अक्षरों का स्पष्ट सार होना चाहिए।');
  if (typeof article.intro !== 'string' || article.intro.trim().length < 250) errors.push('परिचय कम-से-कम 250 अक्षरों का स्पष्ट और उपयोगी संदर्भ होना चाहिए।');
  if (!Array.isArray(article.sections) || article.sections.length < 6) errors.push('कम-से-कम 6 विषय-विशेष मुख्य सेक्शन जरूरी हैं।');
  else {
    const weakSection = article.sections.find((section) => !section.heading || section.heading.trim().length < 6 || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 || section.paragraphs.some((p) => typeof p !== 'string' || p.trim().length < 220));
    if (weakSection) errors.push('हर सेक्शन में कम-से-कम दो विस्तृत, उपयोगी पैराग्राफ (220+ अक्षर) होने चाहिए।');
    const sectionWords = article.sections.reduce((sum, section) => sum + (Array.isArray(section.paragraphs) ? section.paragraphs.reduce((sub, paragraph) => sub + (String(paragraph).match(/[\p{L}\p{N}]+/gu) || []).length, 0) : 0), 0);
    if (sectionWords < 900) errors.push(`मुख्य लेख में कम-से-कम 900 शब्दों की वास्तविक व्याख्या जरूरी है (अभी ${sectionWords})।`);
  }
  const appGuideMode = Array.isArray(sources) && sources.some((source) => source.contentMode === 'app-guide');
  const minimumSteps = appGuideMode ? 3 : 5;
  if (!Array.isArray(article.steps) || article.steps.length < minimumSteps || article.steps.length > 8 || article.steps.some((step) => !step || typeof step.title !== 'string' || typeof step.description !== 'string' || step.title.trim().length < 4 || step.description.trim().length < 60)) {
    errors.push(`इस मार्गदर्शिका में कम-से-कम ${minimumSteps} वास्तविक steps चाहिए; हर step में निर्देश और परिणाम जाँचने का तरीका हो।`);
  }
  if (!Array.isArray(article.faq) || article.faq.length < 5 || article.faq.some((item) => !item || typeof item.question !== 'string' || typeof item.answer !== 'string' || item.question.trim().length < 8 || item.answer.trim().length < 80)) {
    errors.push('कम-से-कम 5 FAQ चाहिए और हर उत्तर कम-से-कम 80 अक्षरों का स्पष्ट उत्तर होना चाहिए।');
  }
  if (typeof article.conclusion !== 'string' || article.conclusion.trim().length < 150) errors.push('निष्कर्ष कम-से-कम 150 अक्षरों का विषय-विशेष निष्कर्ष होना चाहिए।');
  if (!Array.isArray(article.tags) || article.tags.length < 4) errors.push('कम-से-कम 4 विषय-विशेष tags जरूरी हैं।');
  if (!Array.isArray(article.sourceIndexes) || article.sourceIndexes.length < (appGuideMode ? 1 : 2)) errors.push('पर्याप्त स्रोत संदर्भ नहीं मिले।');
  else {
    if (article.sourceIndexes.some((index) => !Number.isInteger(index) || index < 1 || index > (sources?.length || 0))) errors.push('AI ने गलत source index दिया।');
    const selected = [...new Set(article.sourceIndexes)].map((index) => sources?.[index - 1]).filter(Boolean);
    const selectedUrls = new Set(selected.map((source) => source.url).filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url)));
    const availablePublishers = new Set((sources || []).map((source) => source?.publisher).filter(Boolean));
    const selectedPublishers = new Set(selected.map((source) => source?.publisher).filter(Boolean));
    if (!appGuideMode && selectedUrls.size < 2) errors.push('कम-से-कम दो अलग स्रोत URLs का तथ्यात्मक उपयोग और संदर्भ जरूरी है।');
    if (!appGuideMode && availablePublishers.size >= 2 && selectedPublishers.size < 2) errors.push('उपलब्ध अलग-अलग प्रकाशकों में से कम-से-कम दो के स्रोतों का तथ्यात्मक उपयोग और संदर्भ जरूरी है।');
  }
  if (countArticleWords(article) < 1200) errors.push(`पूरा लेख पर्याप्त विस्तृत नहीं है; कम-से-कम 1,200 उपयोगी शब्द जरूरी हैं (अभी ${countArticleWords(article)})।`);
  if (Array.isArray(sources) && containsLongVerbatimOverlap(articleTextForOriginalityCheck(article), sources, 12)) {
    errors.push('लेख के किसी भी हिस्से में स्रोत से 12 या अधिक शब्द लगातार समान मिले; कॉपी/सीधा अनुवाद-जैसा अंश हटाकर नया लेख बनाना जरूरी है।');
  }
  const slug = makeSlug(article.slug);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length < 4) errors.push('URL slug सही नहीं है।');
  if (normalizeTitle(article.title) && publishedTitleKeys.includes(normalizeTitle(article.title))) errors.push('इसी शीर्षक का लेख पहले प्रकाशित हो चुका है।');
  if (!category?.slug) errors.push('श्रेणी कॉन्फ़िगरेशन नहीं मिला।');
  return errors;
}
