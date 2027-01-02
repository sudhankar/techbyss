import { validateEditorialCoherence, validateNoTemplateFiller } from './editorial-quality.mjs';
export const QUEUE_CATEGORIES = [
  'mobile-apps', 'mobile-tips', 'pc-tips', 'technology',
  'cyber-security', 'gadgets', 'internet-digital-services', 'ai-technology',
];

const TEXT_MINIMUMS = { title: 18, description: 120, intro: 400, conclusion: 250 };
export const MINIMUM_MAIN_SECTION_WORDS = 900;
export const MINIMUM_ARTICLE_WORDS = 1400;

function countWords(value) {
  return (String(value || '').match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || []).length;
}

function validSourceList(sources, appGuideMode = false) {
  if (!Array.isArray(sources)) return false;
  const valid = sources.filter((source) => typeof source?.url === 'string' && /^https?:\/\//i.test(source.url));
  const urls = new Set(valid.map((source) => source.url));
  if (appGuideMode) return urls.size >= 1;
  const publishers = new Set(valid.map((source) => String(source.publisher || '').trim().toLowerCase()).filter(Boolean));
  return urls.size >= 2 && publishers.size >= 2;
}

function countArticleWords(article) {
  const values = [
    article?.intro,
    ...(Array.isArray(article?.sections) ? article.sections.flatMap((section) => [section?.heading, ...(section?.paragraphs || []), ...(section?.bullets || [])]) : []),
    ...(Array.isArray(article?.steps) ? article.steps.flatMap((step) => [step?.title, step?.description]) : []),
    ...(Array.isArray(article?.faq) ? article.faq.flatMap((item) => [item?.question ?? item?.q, item?.answer ?? item?.a]) : []),
    article?.conclusion,
  ];
  return values.reduce((sum, value) => sum + countWords(value), 0);
}

export function validateQueuedArticle(article) {
  const errors = [];
  errors.push(...validateEditorialCoherence(article));
  errors.push(...validateNoTemplateFiller(article));
  for (const [field, minimum] of Object.entries(TEXT_MINIMUMS)) {
    if (typeof article?.[field] !== 'string' || article[field].trim().length < minimum) errors.push(`${field} अधूरा है (कम-से-कम ${minimum} अक्षर जरूरी)।`);
  }
    if (!Array.isArray(article?.sections) || article.sections.length < 6 || article.sections.some(section =>
    typeof section?.heading !== 'string' || section.heading.trim().length < 6 || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 ||
    section.paragraphs.some(paragraph => typeof paragraph !== 'string' || paragraph.trim().length < 220)
  )) errors.push('लेख में कम-से-कम 6 अलग सेक्शन और हर सेक्शन में 2 विस्तृत पैराग्राफ (प्रत्येक 220+ अक्षर) जरूरी हैं।');
  const sectionWords = Array.isArray(article?.sections)
    ? article.sections.reduce((sum, section) => sum + (Array.isArray(section?.paragraphs) ? section.paragraphs.reduce((sub, paragraph) => sub + countWords(paragraph), 0) : 0), 0)
    : 0;
  if (sectionWords < MINIMUM_MAIN_SECTION_WORDS) errors.push(`मुख्य लेख में कम-से-कम ${MINIMUM_MAIN_SECTION_WORDS} शब्दों की वास्तविक विषय-विशेष व्याख्या जरूरी है (अभी ${sectionWords})।`);
  if (!Array.isArray(article?.steps) || article.steps.length < 5 || article.steps.some((step) => typeof step?.title !== 'string' || step.title.trim().length < 4 || typeof step?.description !== 'string' || step.description.trim().length < 120)) {
    errors.push('कम-से-कम 5 काम करने योग्य steps चाहिए; हर step में 120+ अक्षरों के ठोस निर्देश और परिणाम-जाँच हो।');
  }
  if (!Array.isArray(article?.faq) || article.faq.length < 5 || article.faq.some((item) => {
    const question = item?.question ?? item?.q;
    const answer = item?.answer ?? item?.a;
    return typeof question !== 'string' || question.trim().length < 8 || typeof answer !== 'string' || answer.trim().length < 80;
  })) errors.push('कम-से-कम 5 FAQ हों और हर उत्तर स्पष्ट तथा विस्तृत हो।');
  if (!Array.isArray(article?.tags) || article.tags.length < 4) errors.push('कम-से-कम 4 विषय-विशेष टैग जरूरी हैं।');
  if (!validSourceList(article?.sources, article?.contentType === 'app-guide')) errors.push(article?.contentType === 'app-guide' ? 'app-guide के लिए कम-से-कम एक आधिकारिक help source URL जरूरी है।' : 'कम-से-कम दो अलग आधिकारिक source URLs जरूरी हैं।');
  const totalWords = countArticleWords(article);
  if (totalWords < MINIMUM_ARTICLE_WORDS) errors.push(`पूरा लेख कम-से-कम ${MINIMUM_ARTICLE_WORDS} शब्दों का होना चाहिए (अभी ${totalWords})।`);
  if (typeof article?.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug) || article.slug.length < 4) errors.push('slug गलत है।');
  return errors;
}

export function orderedQueueCandidates(queue, categoryOrder) {
  const candidates = [];
  for (const category of categoryOrder) queue.forEach((article, index) => {
    if (article?.queueStatus === 'approved' && article.category === category) candidates.push({ article, index });
  });
  return candidates;
}

export function refillBudgetForDate(state, date, maxPerDay = 2, maxAttemptsPerDay = 9) {
  const current = state?.queueRefillStats;
  const isSameDate = current?.date === date;
  const generatedCount = isSameDate ? Number(current.generatedCount) || 0 : 0;
  const attemptCount = isSameDate ? Number(current.attemptCount) || 0 : 0;
  return {
    generatedCount,
    remaining: Math.max(0, maxPerDay - generatedCount),
    attemptCount,
    remainingAttempts: Math.max(0, maxAttemptsPerDay - attemptCount),
  };
}
