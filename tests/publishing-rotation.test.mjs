import test from 'node:test';
import assert from 'node:assert/strict';
import { getDailyPublishingBudget, getNextPacificMidnight, prioritizeCategoriesByPublicationAge } from '../scripts/lib/publishing-rotation.mjs';

const categories = [
  { slug: 'mobile-apps' },
  { slug: 'mobile-tips' },
  { slug: 'pc-tips' },
  { slug: 'technology' },
];

test('a category with no published article gets priority over recently served categories', () => {
  const ordered = prioritizeCategoriesByPublicationAge(categories, {
    'mobile-tips': '2026-12-16T06:00:00.000Z',
    'pc-tips': '2026-12-15T06:00:00.000Z',
    technology: '2026-12-17T05:00:00.000Z',
  }, 2);
  assert.equal(ordered[0].slug, 'mobile-apps');
  assert.equal(ordered[1].slug, 'pc-tips');
});

test('category cursor rotates the order when publication history is tied', () => {
  const ordered = prioritizeCategoriesByPublicationAge(categories, {}, 2);
  assert.deepEqual(ordered.map((item) => item.slug), ['pc-tips', 'technology', 'mobile-apps', 'mobile-tips']);
});

test('same-day scheduled retries share the two-post and nine-attempt daily limits', () => {
  const budget = getDailyPublishingBudget({
    today: '2026-12-17',
    dailyStats: {
      date: '2026-12-17', publishedCount: 1, aiAttempts: 2,
      publishedCategories: ['technology'], attemptedSourceUrls: ['https://source.example/article'], quotaBlocked: false,
    },
    publishedToday: [{ category: 'technology' }],
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(budget.remainingPosts, 1);
  assert.equal(budget.remainingAttempts, 7);
  assert.deepEqual(budget.publishedCategories, ['technology']);
  assert.deepEqual(budget.attemptedSourceUrls, ['https://source.example/article']);
});


test('legacy same-day state retries sources that older publisher versions prematurely marked as attempted', () => {
  const budget = getDailyPublishingBudget({
    today: '2026-12-18',
    dailyStats: {
      date: '2026-12-18', aiAttempts: 4,
      attemptedSourceUrls: ['https://source.example/503'],
    },
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(budget.aiAttempts, 4);
  assert.equal(budget.remainingAttempts, 5);
  assert.deepEqual(budget.attemptedSourceUrls, []);
});

test('quota blocks persist until the next Pacific midnight, even across India dates', () => {
  const resetAt = '2026-12-18T08:00:00.000Z';
  const blockedSameDate = getDailyPublishingBudget({
    today: '2026-12-18',
    now: new Date('2026-12-18T07:00:00.000Z'),
    dailyStats: { date: '2026-12-18', publishedCount: 0, aiAttempts: 1, quotaBlocked: true, quotaBlockReason: 'daily quota', quotaBlockResetAt: resetAt },
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(blockedSameDate.quotaBlocked, true);
  assert.equal(blockedSameDate.quotaBlockReason, 'daily quota');

  const blockedNextIndiaDate = getDailyPublishingBudget({
    today: '2026-12-19',
    now: new Date('2026-12-18T07:30:00.000Z'),
    dailyStats: { date: '2026-12-18', quotaBlocked: true, quotaBlockReason: 'daily quota', quotaBlockResetAt: resetAt },
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(blockedNextIndiaDate.quotaBlocked, true);
  assert.equal(blockedNextIndiaDate.remainingAttempts, 9);

  const afterPacificReset = getDailyPublishingBudget({
    today: '2026-12-19',
    now: new Date('2026-12-18T08:01:00.000Z'),
    dailyStats: { date: '2026-12-18', quotaBlocked: true, quotaBlockReason: 'daily quota', quotaBlockResetAt: resetAt },
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(afterPacificReset.quotaBlocked, false);
});

test('Pacific quota reset calculation respects standard time, daylight time, and DST transition midnight', () => {
  assert.equal(getNextPacificMidnight(new Date('2026-12-18T18:00:00.000Z')).toISOString(), '2026-12-19T08:00:00.000Z');
  assert.equal(getNextPacificMidnight(new Date('2026-07-18T18:00:00.000Z')).toISOString(), '2026-07-19T07:00:00.000Z');
  assert.equal(getNextPacificMidnight(new Date('2026-03-07T18:00:00.000Z')).toISOString(), '2026-03-08T08:00:00.000Z');
  assert.equal(getNextPacificMidnight(new Date('2026-10-31T18:00:00.000Z')).toISOString(), '2026-11-01T07:00:00.000Z');
});

test('publisher state migrates safely when no dailyStats field exists', () => {
  const budget = getDailyPublishingBudget({
    today: '2026-12-17',
    dailyStats: null,
    publishedToday: [{ category: 'mobile-apps' }],
    maxPosts: 2,
    maxAttempts: 9,
  });
  assert.equal(budget.publishedCount, 1);
  assert.equal(budget.remainingPosts, 1);
  assert.equal(budget.remainingAttempts, 9);
});


test('mobile-apps is first when its publishing history is tied with another empty category', () => {
  const ordered = prioritizeCategoriesByPublicationAge([
    { slug: 'gadgets' },
    { slug: 'mobile-apps', priority: -1 },
    { slug: 'technology' },
  ], {}, 2);
  assert.equal(ordered[0].slug, 'mobile-apps');
});
