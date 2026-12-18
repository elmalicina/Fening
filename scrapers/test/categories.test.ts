// The app's category tree and the scraper's categories must agree
// (src/lib/categories.ts and scrapers/basket.ts). Run: npm run test:scrapers
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MAIN_CATEGORIES } from '../../src/lib/categories.ts';
import { CATEGORIES } from '../basket.ts';

const subs = MAIN_CATEGORIES.flatMap((main) => main.subcategories);

describe('app categories and scraper categories', () => {
  it('every scraper category is a subcategory in the app, marked as scraped', () => {
    for (const { id } of CATEGORIES) {
      const sub = subs.find((item) => item.id === id && item.category === id);
      assert.ok(sub, `${id} is in scrapers/basket.ts but not in src/lib/categories.ts`);
      assert.equal(sub.scraped, true, `${id} is scraped: set scraped to true (add it to SCRAPED)`);
    }
  });

  it('every subcategory marked as scraped is in the scraper', () => {
    for (const sub of subs.filter((item) => item.scraped)) {
      assert.ok(
        CATEGORIES.some((category) => category.id === sub.id),
        `${sub.id} is marked as scraped but is not in scrapers/basket.ts`,
      );
    }
  });
});
