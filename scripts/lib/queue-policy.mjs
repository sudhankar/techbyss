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
  const validSources = Array.isArray(article?.sources) ? article.sources.filter(source => source && typeof source.title === 'string' && source.title.trim() && typeof source.publisher === 'string' && source.publisher.trim() && typeof source.url === 'string' && /^https:\/\//i.test(source.url)) : [];
  if (validSources.length < 1) errors.push('कम-से-कम एक उपयोगी स्रोत-संदर्भ जरूरी है।');
  const corpusText = [article?.intro, article?.conclusion, ...(Array.isArray(article?.sections) ? article.sections.flatMap(section => [section?.heading, ...(section?.paragraphs || [])]) : [])].filter(Boolean).join(' ').toLocaleLowerCase('hi-IN');
  const legacyPhrases = [
    'हर उपयोगकर्ता का काम, डिवाइस और जोखिम अलग होता है',
    'किसी एक संकेत को पूर्ण सुरक्षा, बेहतर प्रदर्शन या निश्चित परिणाम का प्रमाण न मानें',
    'आधिकारिक help सामग्री में उपलब्ध विकल्प और उनकी सीमाएँ पढ़ें',
    'एक बार में एक बदलाव करें और उसका असर जाँचें',
    'यह जाँच केवल पहली बार करने की चीज नहीं है',
    'संवेदनशील जानकारी साझा करने से रुकें और सहायता के आधिकारिक माध्यम से पुष्टि करें',
    'पहले अपनी जरूरत समझें, फिर उपलब्ध आधिकारिक जानकारी के आधार पर छोटे और जाँचे जा सकने वाले कदम उठाएँ'
  ];
  if (legacyPhrases.some(phrase => corpusText.includes(phrase.toLocaleLowerCase('hi-IN')))) errors.push('लेख में पुराना सामान्य टेम्पलेट मिला; विषय-विशेष सामग्री जरूरी है।');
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


export function advanceQueueSourceCursor(state, categorySlug, sourceCount) {
  state.queueSourceCursors ||= {};
  const count = Math.max(1, Number.isInteger(sourceCount) && sourceCount > 0 ? sourceCount : 1);
  const current = Number.isInteger(state.queueSourceCursors[categorySlug])
    ? state.queueSourceCursors[categorySlug] % count
    : 0;
  const next = (current + 1) % count;
  state.queueSourceCursors[categorySlug] = next;
  return next;
}

export function refillBudgetForDate(state, date, maxPerDay = 2) {
  const current = state?.queueRefillStats;
  const generatedCount = current?.date === date ? Number(current.generatedCount) || 0 : 0;
  return { generatedCount, remaining: Math.max(0, maxPerDay - generatedCount) };
}
