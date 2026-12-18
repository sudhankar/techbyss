/** Rotate the configured category list from the saved next-category cursor. */
function normalizedCursor(length, cursor) {
  return Number.isInteger(cursor) ? ((cursor % length) + length) % length : 0;
}

/**
 * Keep compatibility with the project's existing publisher-age ordering.
 * Categories with no publication history come first; ties follow the saved cursor.
 */
export function prioritizeCategoriesByPublicationAge(categories = [], lastPublishedByCategory = {}, cursor = 0) {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const safeCursor = Number.isInteger(cursor)
    ? ((cursor % categories.length) + categories.length) % categories.length
    : 0;
  const tieOrder = new Map(
    categories.map((category, index) => [
      category.slug,
      (index - safeCursor + categories.length) % categories.length,
    ]),
  );

  return [...categories].sort((a, b) => {
    const dateA = Date.parse(lastPublishedByCategory[a.slug] || '') || 0;
    const dateB = Date.parse(lastPublishedByCategory[b.slug] || '') || 0;
    if (dateA !== dateB) return dateA - dateB;
    const priorityDifference = (Number(a.priority) || 0) - (Number(b.priority) || 0);
    if (priorityDifference) return priorityDifference;
    return (tieOrder.get(a.slug) ?? 0) - (tieOrder.get(b.slug) ?? 0);
  });
}

export function rotateCategories(categories = [], cursor = 0) {
  if (!Array.isArray(categories) || categories.length === 0) return [];
  const start = normalizedCursor(categories.length, cursor);
  return [...categories.slice(start), ...categories.slice(0, start)];
}

/**
 * Point to the category after the last one checked. When an entire cycle had
 * no article to publish, move the starting position forward so the next run
 * does not repeat the same category order forever.
 */
export function getNextCategoryCursor(categories = [], startCursor = 0, lastCheckedSlug = null) {
  if (!Array.isArray(categories) || categories.length === 0) return 0;
  const start = normalizedCursor(categories.length, startCursor);
  const lastIndex = categories.findIndex((category) => category.slug === lastCheckedSlug);
  if (lastIndex < 0) return (start + 1) % categories.length;
  const lastIndexInRotatedOrder = (start + categories.length - 1) % categories.length;
  if (lastIndex === lastIndexInRotatedOrder) return (start + 1) % categories.length;
  return (lastIndex + 1) % categories.length;
}

/**
 * Resume a day's budget across multiple scheduled/manual workflow runs.
 * The filesystem count wins over stale state so older publisher versions migrate safely.
 */
export function getDailyPublishingBudget({
  today,
  dailyStats,
  publishedToday = [],
  maxPosts = 2,
  maxAttempts = 4,
}) {
  const sameDayStats = dailyStats?.date === today ? dailyStats : {};
  const publishedCount = Math.max(
    publishedToday.length,
    Number.isInteger(sameDayStats.publishedCount) ? sameDayStats.publishedCount : 0,
  );
  const aiAttempts = Number.isInteger(sameDayStats.aiAttempts) ? sameDayStats.aiAttempts : 0;
  const categoriesFromFiles = publishedToday.map((article) => article.category).filter(Boolean);
  const categoriesFromState = Array.isArray(sameDayStats.publishedCategories)
    ? sameDayStats.publishedCategories
    : [];

  return {
    publishedCount,
    aiAttempts,
    publishedCategories: [...new Set([...categoriesFromFiles, ...categoriesFromState])],
    remainingPosts: Math.max(0, maxPosts - publishedCount),
    remainingAttempts: Math.max(0, maxAttempts - aiAttempts),
    attemptedSourceUrls: Array.isArray(sameDayStats.attemptedSourceUrls) ? [...sameDayStats.attemptedSourceUrls] : [],
    results: sameDayStats.results && typeof sameDayStats.results === 'object' && !Array.isArray(sameDayStats.results)
      ? { ...sameDayStats.results }
      : {},
  };
}
