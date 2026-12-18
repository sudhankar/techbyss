
/** Return the next midnight boundary in Google's Pacific-time RPD quota timezone. */
export function getNextPacificMidnight(now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hourCycle: 'h23',
  });
  const readParts = (date) => Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  const current = readParts(now);
  const targetUtcMidnight = Date.UTC(
    Number(current.year), Number(current.month) - 1, Number(current.day) + 1, 0, 0, 0,
  );

  // Solve local-midnight -> UTC iteratively so DST transition days use the
  // correct offset at 00:00, not the offset later in that same day.
  let candidate = targetUtcMidnight;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const local = readParts(new Date(candidate));
    const localAsUtc = Date.UTC(
      Number(local.year), Number(local.month) - 1, Number(local.day),
      Number(local.hour), Number(local.minute), Number(local.second),
    );
    const offset = localAsUtc - candidate;
    const adjusted = targetUtcMidnight - offset;
    if (adjusted === candidate) break;
    candidate = adjusted;
  }
  return new Date(candidate);
}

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
  now = new Date(),
}) {
  const sameDayStats = dailyStats?.date === today ? dailyStats : {};
  const storedQuotaResetAt = Date.parse(dailyStats?.quotaBlockResetAt || '');
  const hasFuturePacificQuotaBlock = dailyStats?.quotaBlocked === true
    && Number.isFinite(storedQuotaResetAt)
    && storedQuotaResetAt > now.getTime();
  const legacySameDayQuotaBlock = sameDayStats.quotaBlocked === true
    && !Number.isFinite(storedQuotaResetAt);
  const quotaBlocked = hasFuturePacificQuotaBlock || legacySameDayQuotaBlock;
  const publishedCount = Math.max(
    publishedToday.length,
    Number.isInteger(sameDayStats.publishedCount) ? sameDayStats.publishedCount : 0,
  );
  const aiAttempts = Number.isInteger(sameDayStats.aiAttempts) ? sameDayStats.aiAttempts : 0;
  // Old publisher versions marked source URLs before the HTTP request, even on 503/timeouts.
  // Once the retry-aware quota flag exists, the source list is safe to reuse as a real daily skip-list.
  const hasRetryAwareState = typeof sameDayStats.quotaBlocked === 'boolean';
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
    attemptedSourceUrls: hasRetryAwareState && Array.isArray(sameDayStats.attemptedSourceUrls) ? [...sameDayStats.attemptedSourceUrls] : [],
    quotaBlocked,
    quotaBlockReason: quotaBlocked && typeof dailyStats?.quotaBlockReason === 'string' ? dailyStats.quotaBlockReason : '',
    quotaBlockResetAt: hasFuturePacificQuotaBlock ? new Date(storedQuotaResetAt).toISOString() : null,
    results: sameDayStats.results && typeof sameDayStats.results === 'object' && !Array.isArray(sameDayStats.results)
      ? { ...sameDayStats.results }
      : {},
  };
}
