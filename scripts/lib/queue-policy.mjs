export const QUEUE_CATEGORIES = [
  'mobile-apps', 'mobile-tips', 'pc-tips', 'technology',
  'cyber-security', 'gadgets', 'internet-digital-services', 'ai-technology',
];

const TEXT_MINIMUMS = { title: 18, description: 60, intro: 40, conclusion: 40 };

export function validateQueuedArticle(article) {
  const errors = [];
  for (const [field, minimum] of Object.entries(TEXT_MINIMUMS)) {
    if (typeof article?.[field] !== 'string' || article[field].trim().length < minimum) errors.push(`${field} अधूरा है (कम-से-कम ${minimum} अक्षर जरूरी)।`);
  }
  if (!Array.isArray(article?.keyPoints) || article.keyPoints.length < 4) errors.push('कम-से-कम 4 मुख्य बिंदु जरूरी हैं।');
  if (!Array.isArray(article?.sections) || article.sections.length < 4 || article.sections.some(section =>
    typeof section?.heading !== 'string' || !section.heading.trim() || !Array.isArray(section.paragraphs) || section.paragraphs.length < 2 ||
    section.paragraphs.some(paragraph => typeof paragraph !== 'string' || paragraph.trim().length < 100)
  )) errors.push('लेख के सेक्शन/पैराग्राफ की संरचना अधूरी है।');
  if (!Array.isArray(article?.faq) || article.faq.length < 3) errors.push('कम-से-कम 3 FAQ जरूरी हैं।');
  if (!Array.isArray(article?.tags) || article.tags.length < 3) errors.push('कम-से-कम 3 टैग जरूरी हैं।');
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
