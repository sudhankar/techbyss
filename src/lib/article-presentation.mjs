const STOP_WORDS = new Set([
  'और', 'का', 'की', 'के', 'में', 'पर', 'से', 'को', 'है', 'हैं', 'करें', 'करना',
  'देखें', 'रखें', 'पहचानें', 'जाँचें', 'लिए', 'एक', 'यह', 'इस', 'उस', 'भी',
  'the', 'and', 'for', 'with', 'from', 'your', 'how', 'to', 'कर', 'या', 'तक',
]);

function normalize(value = '') {
  return String(value).normalize('NFKC').toLocaleLowerCase('hi-IN')
    .replace(/[’'"“”‘]/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

function contentTokens(value = '') {
  return new Set(normalize(value).split(/\s+/u).filter((token) => token.length > 1 && !STOP_WORDS.has(token)));
}

function titlePart(value = '') {
  return String(value).split(/[—–:|]/u, 1)[0].trim();
}

function titleMatches(left, right) {
  const a = contentTokens(left);
  const b = contentTokens(right);
  if (!a.size || !b.size) return false;
  if (normalize(left) === normalize(right)) return true;
  let overlap = 0;
  for (const token of a) if (b.has(token)) overlap += 1;
  const smallerCoverage = overlap / Math.min(a.size, b.size);
  const jaccard = overlap / (a.size + b.size - overlap);
  return smallerCoverage >= 0.7 && jaccard >= 0.4;
}

function splitSentences(value = '') {
  return String(value).match(/[^।.!?]+[।.!?]?/gu)?.map((part) => part.trim()).filter(Boolean) || [];
}

function cleanSentences(value, shouldRemove) {
  return splitSentences(value).filter((sentence) => !shouldRemove(sentence)).join(' ').replace(/\s+/gu, ' ').trim();
}

export function cleanArticleIntro(article) {
  return cleanSentences(article?.intro || '', (sentence) => {
    const sentenceKey = normalize(sentence);
    const descriptionKey = normalize(article?.description || '');
    return (descriptionKey && sentenceKey === descriptionKey)
      || /इस लेख में.+पर क्रम से चर्चा है/u.test(sentence)
      || /व्यावहारिक रूप से.+के चरण अपनाएँ.+परिणाम जाँचें/u.test(sentence);
  });
}

export function cleanArticleConclusion(value = '') {
  return cleanSentences(value, (sentence) =>
    /इस विषय पर अगला कदम उठाते समय/u.test(sentence)
    || /केवल menu में विकल्प दिखना सफलता का प्रमाण नहीं/u.test(sentence)
    || /अगला व्यावहारिक कदम है/u.test(sentence)
    || /की स्थिति जाँचें और बदलाव का असर दर्ज करें/u.test(sentence)
    || /यदि अपेक्षित नतीजा न मिले तो पिछली setting बहाल करें/u.test(sentence)
  );
}

export function cleanStepDescription(value = '') {
  return cleanSentences(value, (sentence) =>
    /इस चरण के बाद स्क्रीन पर दिखी स्थिति पढ़ें/u.test(sentence)
    || /इस चरण में.+उपलब्ध विकल्प की पुष्टि करें/u.test(sentence)
    || /चुना हुआ बदलाव दर्ज करें और उसी सुविधा में परिणाम जाँचें/u.test(sentence)
  );
}

export function shouldRenderSteps(article) {
  const steps = Array.isArray(article?.steps) ? article.steps : [];
  const headings = Array.isArray(article?.sections) ? article.sections.map((section) => section?.heading || '') : [];
  if (steps.length < 2 || !headings.length) return steps.length >= 2;
  const repeated = steps.filter((step) => headings.some((heading) => titleMatches(step?.title || '', heading))).length;
  // यदि आधे या अधिक step titles पहले ही मुख्य sections में मौजूद हैं, तो
  // अलग step-list वही सामग्री दोहराएगी; sections को ही मुख्य निर्देश रहने दें।
  return repeated < Math.ceil(steps.length / 2);
}

export function shouldRenderKeyPoints(article) {
  const points = Array.isArray(article?.keyPoints) ? article.keyPoints : [];
  if (!points.length) return false;
  const references = [
    ...(Array.isArray(article?.steps) ? article.steps.map((step) => step?.title || '') : []),
    ...(Array.isArray(article?.sections) ? article.sections.map((section) => section?.heading || '') : []),
  ];
  if (!references.length) return true;
  const repeated = points.filter((point) => references.some((reference) => titleMatches(titlePart(point), reference))).length;
  return repeated < Math.ceil(points.length / 2);
}

export function getArticlePresentation(article) {
  return {
    intro: cleanArticleIntro(article),
    conclusion: cleanArticleConclusion(article?.conclusion || ''),
    steps: (Array.isArray(article?.steps) ? article.steps : []).map((step) => ({
      ...step,
      description: cleanStepDescription(step?.description || ''),
    })),
    showSteps: shouldRenderSteps(article),
    showKeyPoints: shouldRenderKeyPoints(article),
  };
}
