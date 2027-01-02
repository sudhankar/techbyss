function countWords(value) {
  return (String(value || '').match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu) || []).length;
}

export function countVisibleArticleWords(article) {
  const values = [
    article?.intro,
    ...(Array.isArray(article?.sections) ? article.sections.flatMap((section) => [
      section?.heading,
      ...(Array.isArray(section?.paragraphs) ? section.paragraphs : []),
      ...(Array.isArray(section?.bullets) ? section.bullets : []),
    ]) : []),
    ...(Array.isArray(article?.steps) ? article.steps.flatMap((step) => [step?.title, step?.description]) : []),
    ...(Array.isArray(article?.faq) ? article.faq.flatMap((item) => [item?.question ?? item?.q, item?.answer ?? item?.a]) : []),
    article?.conclusion,
  ];
  return values.reduce((sum, value) => sum + countWords(value), 0);
}

// Approximate a normal Hindi reading pace; never infer reading time from character count.
export function readingTimeForArticle(article) {
  return Math.max(5, Math.ceil(countVisibleArticleWords(article) / 200));
}
