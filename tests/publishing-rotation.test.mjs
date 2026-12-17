import test from 'node:test';
import assert from 'node:assert/strict';
import { getDailyPublishingBudget, prioritizeCategoriesByPublicationAge } from '../scripts/lib/publishing-rotation.mjs';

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

test('same-day scheduled retries keep the two-post and four-attempt daily limits shared', () => {
  const budget = getDailyPublishingBudget({
    today: '2026-12-17',
    dailyStats: {
      date: '2026-12-17', publishedCount: 1, aiAttempts: 2,
      publishedCategories: ['technology'], attemptedSourceUrls: ['https://source.example/article'],
    },
    publishedToday: [{ category: 'technology' }],
    maxPosts: 2,
    maxAttempts: 4,
  });
  assert.equal(budget.remainingPosts, 1);
  assert.equal(budget.remainingAttempts, 2);
  assert.deepEqual(budget.publishedCategories, ['technology']);
  assert.deepEqual(budget.attemptedSourceUrls, ['https://source.example/article']);
});

test('publisher state migrates safely when no dailyStats field exists', () => {
  const budget = getDailyPublishingBudget({
    today: '2026-12-17',
    dailyStats: null,
    publishedToday: [{ category: 'mobile-apps' }],
    maxPosts: 2,
    maxAttempts: 4,
  });
  assert.equal(budget.publishedCount, 1);
  assert.equal(budget.remainingPosts, 1);
  assert.equal(budget.remainingAttempts, 4);
});


test('mobile-apps is first when its publishing history is tied with another empty category', () => {
  const ordered = prioritizeCategoriesByPublicationAge([
    { slug: 'gadgets' },
    { slug: 'mobile-apps', priority: -1 },
    { slug: 'technology' },
  ], {}, 2);
  assert.equal(ordered[0].slug, 'mobile-apps');
});
