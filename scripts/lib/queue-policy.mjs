import { validateEditorialCoherence } from './editorial-quality.mjs';
export const QUEUE_CATEGORIES = [
  'mobile-apps', 'mobile-tips', 'pc-tips', 'technology',
  'cyber-security', 'gadgets', 'internet-digital-services', 'ai-technology',
];

const TEXT_MINIMUMS = { title: 18, description: 120, intro: 400, conclusion: 250 };

function countWords(value) {
  return (String(value || '').match(/[\p{L}\p{N}]+/gu) || []).length;
}

function validSourceList(sources, appGuideMode = false) {
  if (!Array.isArray(sources)) return false;
  const urls = sources.map((source) => source?.url).filter((url) => typeof url === 'string' && /^https?:\/\//i.test(url));
  return new Set(urls).size >= (appGuideMode ? 1 : 2);
}

export function validateQueuedArticle(article) {
  const errors = [];
  errors.push(...validateEditorialCoherence(article));
  for (const [field, minimum] of Object.entries(TEXT_MINIMUMS)) {
    if (typeof article?.[field] !== 'string' || article[field].trim().length < minimum) errors.push(`${field} अधूरा है (कम-से-कम ${minimum} अक्षर जरूरी)।`);
  }
  if (!Array.isArray(article?.keyPoints) || article.keyPoints.length < 5 || article.keyPoints.some((point) => typeof point !== 'string' || point.trim().length < 25)) {
    errors.push('कम-से-कम 5 विषय-विशेष मुख्य बिंदु जरूरी हैं।');
  }
  if (!Array.isArray(article?.sections) || article.sections.length < 6 || article.sections.some(section =>
    typeof section?.heading !== 'string' || section.heading.trim().length < 6 || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 ||
    section.paragraphs.some(paragraph => typeof paragraph !== 'string' || paragraph.trim().length < 120)
  )) errors.push('लेख में कम-से-कम 6 अलग सेक्शन और हर सेक्शन में 2 विस्तृत पैराग्राफ जरूरी हैं।');
  const sectionWords = Array.isArray(article?.sections)
    ? article.sections.reduce((sum, section) => sum + (Array.isArray(section?.paragraphs) ? section.paragraphs.reduce((sub, paragraph) => sub + countWords(paragraph), 0) : 0), 0)
    : 0;
  if (sectionWords < 350) errors.push(`मुख्य लेख में कम-से-कम 350 शब्दों की विषय-विशेष व्याख्या जरूरी है (अभी ${sectionWords})।`);
  if (!Array.isArray(article?.steps) || article.steps.length < 5 || article.steps.some((step) => typeof step?.title !== 'string' || step.title.trim().length < 4 || typeof step?.description !== 'string' || step.description.trim().length < 100)) {
    errors.push('कम-से-कम 5 काम करने योग्य steps चाहिए; हर step में विस्तृत निर्देश और जाँच हो।');
  }
  if (!Array.isArray(article?.faq) || article.faq.length < 5 || article.faq.some((item) => {
    const question = item?.question ?? item?.q;
    const answer = item?.answer ?? item?.a;
    return typeof question !== 'string' || question.trim().length < 8 || typeof answer !== 'string' || answer.trim().length < 80;
  })) errors.push('कम-से-कम 5 FAQ हों और हर उत्तर स्पष्ट तथा विस्तृत हो।');
  if (!Array.isArray(article?.tags) || article.tags.length < 4) errors.push('कम-से-कम 4 विषय-विशेष टैग जरूरी हैं।');
  if (!validSourceList(article?.sources, article?.contentType === 'app-guide')) errors.push(article?.contentType === 'app-guide' ? 'app-guide के लिए कम-से-कम एक आधिकारिक help source URL जरूरी है।' : 'कम-से-कम दो अलग आधिकारिक source URLs जरूरी हैं।');
  const totalWords = countWords(article?.intro) + sectionWords + (Array.isArray(article?.steps) ? article.steps.reduce((sum, step) => sum + countWords(step?.title) + countWords(step?.description), 0) : 0) + (Array.isArray(article?.faq) ? article.faq.reduce((sum, item) => sum + countWords(item?.question ?? item?.q) + countWords(item?.answer ?? item?.a), 0) : 0) + countWords(article?.conclusion);
  if (totalWords < 900) errors.push(`पूरा लेख कम-से-कम 900 शब्दों का होना चाहिए (अभी ${totalWords})।`);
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

export function refillBudgetForDate(state, date, maxPerDay = 2) {
  const current = state?.queueRefillStats;
  const generatedCount = current?.date === date ? Number(current.generatedCount) || 0 : 0;
  return { generatedCount, remaining: Math.max(0, maxPerDay - generatedCount) };
}
