import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { collectPages, type Page } from '../lib/paging.ts';

// A fake store with 3 pages: [1,2] [3,4] [5]. Records which pages were asked for.
function fakeStore(pages: number[][], lastFlag = true) {
  const asked: number[] = [];
  const fetchPage = async (i: number): Promise<Page<number>> => {
    asked.push(i);
    return { items: pages[i] ?? [], isLast: lastFlag && i === pages.length - 1 };
  };
  return { asked, fetchPage };
}
const opts = { maxPages: 100, delayMs: 0 };

describe('reading a store page by page', () => {
  it('reads every page and stops at the last one', async () => {
    const s = fakeStore([[1, 2], [3, 4], [5]]);
    assert.deepEqual(await collectPages(s.fetchPage, opts), [1, 2, 3, 4, 5]);
    assert.deepEqual(s.asked, [0, 1, 2]); // no request after the last page
  });

  it('stops at an empty page even if the store never says "last"', async () => {
    const s = fakeStore([[1, 2], [3]], false);
    assert.deepEqual(await collectPages(s.fetchPage, opts), [1, 2, 3]);
    assert.deepEqual(s.asked, [0, 1, 2]);
  });

  it('stops early when --limit is reached', async () => {
    const s = fakeStore([[1, 2], [3, 4], [5]]);
    assert.deepEqual(await collectPages(s.fetchPage, { ...opts, limit: 3 }), [1, 2, 3]);
    assert.deepEqual(s.asked, [0, 1]); // page 3 was never requested
  });

  it('never reads more than maxPages (safety net)', async () => {
    const s = fakeStore([[1], [2], [3], [4]], false);
    assert.deepEqual(await collectPages(s.fetchPage, { ...opts, maxPages: 2 }), [1, 2]);
    assert.deepEqual(s.asked, [0, 1]);
  });
});
