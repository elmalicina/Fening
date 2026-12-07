import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { HTTP } from '../config.ts';
import { HttpError, withRetry } from '../lib/http.ts';
import { cleanRecords, runScrapers } from '../lib/runner.ts';
import type { RawProduct, ScrapeContext, StoreScraper } from '../stores/types.ts';

const p = (id: string, over: Partial<RawProduct> = {}): RawProduct => ({
  store: 'test', id, name: `Product ${id}`, price: 1, query: 'mlijeko', scrapedAt: 'now', ...over,
});
const fast = { maxAttempts: 3, retryBaseMs: 1 };
const ctx: ScrapeContext = { options: { limit: 1, maxPages: 1, http: { ...HTTP, delayMs: 0 }, now: 'now' } };
const store = (id: string, scrape: () => Promise<RawProduct[]>): StoreScraper => ({ id, name: id, url: '', needsBrowser: false, scrape });

describe('cleaning scraped records', () => {
  it('removes duplicates and keeps every category the product was found under', () => {
    const { products } = cleanRecords([p('1'), p('1', { query: 'jogurt' }), p('2')]);
    assert.equal(products.length, 2);
    assert.deepEqual(products[0].queries, ['mlijeko', 'jogurt']);
  });

  it('skips records without id, name or a valid price', () => {
    const { products, skipped } = cleanRecords([p(''), p('2', { name: ' ' }), p('3', { price: NaN }), p('4', { price: 0 }), p('5')]);
    assert.deepEqual(products.map((x) => x.id), ['5']);
    assert.equal(skipped.length, 4);
  });
});

describe('store isolation', () => {
  it('a failing store does not stop the others', async () => {
    const saved: string[] = [];
    const results = await runScrapers(
      [store('a', async () => { throw new Error('site down'); }), store('b', async () => [p('1')])],
      ctx,
      async (s) => { saved.push(s); },
    );
    assert.deepEqual(saved, ['b']);
    assert.deepEqual(results.map((r) => [r.store, r.ok]), [['a', false], ['b', true]]);
  });

  it('does not overwrite previous data when a store returns nothing', async () => {
    const saved: string[] = [];
    const [r] = await runScrapers([store('a', async () => [])], ctx, async (s) => { saved.push(s); });
    assert.equal(r.ok, false);
    assert.deepEqual(saved, []);
  });
});

describe('retries', () => {
  it('retries temporary errors (5xx, network) and then succeeds', async () => {
    let calls = 0;
    const value = await withRetry('t', async () => {
      calls++;
      if (calls === 1) throw new HttpError(503, 'HTTP 503');
      if (calls === 2) throw new Error('timeout');
      return 'ok';
    }, fast);
    assert.equal(value, 'ok');
    assert.equal(calls, 3);
  });

  it('does not retry when the site refuses (403)', async () => {
    let calls = 0;
    await assert.rejects(withRetry('t', async () => { calls++; throw new HttpError(403, 'HTTP 403'); }, fast), /HTTP 403/);
    assert.equal(calls, 1);
  });

  it('gives up after maxAttempts', async () => {
    let calls = 0;
    await assert.rejects(withRetry('t', async () => { calls++; throw new HttpError(500, 'HTTP 500'); }, fast), /after 3 attempts/);
    assert.equal(calls, 3);
  });
});
