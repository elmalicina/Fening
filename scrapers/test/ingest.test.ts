import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  chunk,
  notOlderThanStored,
  planPriceRows,
  priceChanged,
  toListingRow,
  type PriceValues,
} from '../lib/ingest.ts';
import type { RawProduct } from '../stores/types.ts';

const MON = '2026-12-07T10:00:00.000Z';
const TUE = '2026-12-08T10:00:00.000Z';

const p = (id: string, over: Partial<RawProduct> = {}): RawProduct => ({
  store: 'amko', id, name: `Product ${id}`, price: 3.1, regularPrice: 3.1, onSale: false,
  query: 'mlijeko', scrapedAt: TUE, ...over,
});
const values = (price: number, regular_price: number | null = price, on_sale = false): PriceValues => ({ price, regular_price, on_sale });

describe('save a Price row only when something changed', () => {
  it('a Listing with no price yet always gets a row', () => {
    assert.equal(priceChanged(undefined, values(3.1)), true);
  });

  it('the same price, regular price and sale status: no new row', () => {
    assert.equal(priceChanged(values(3.1), values(3.1)), false);
  });

  it('a changed price, regular price or sale status: new row', () => {
    assert.equal(priceChanged(values(3.1), values(2.99)), true);
    assert.equal(priceChanged(values(3.1, 3.1), values(3.1, 3.5)), true);
    assert.equal(priceChanged(values(2.5, 3.1, true), values(2.5, 3.1, false)), true);
  });

  it('a missing regular price is different from a regular price', () => {
    assert.equal(priceChanged(values(3.1, null), values(3.1, 3.1)), true);
    assert.equal(priceChanged(values(3.1, null), values(3.1, null)), false);
  });

  it('compares money in cents, so rounding noise is not a change', () => {
    // 1.1 + 0.2 is 1.3000000000000003 in JavaScript
    assert.equal(priceChanged(values(1.3), values(1.1 + 0.2)), false);
  });
});

describe('planning Price rows', () => {
  const ids = new Map([['1', 11], ['2', 12], ['3', 13]]);

  it('adds rows only for new or changed prices and counts the unchanged ones', () => {
    const latest = new Map([[11, values(3.1)], [12, values(5)]]); // 13 has no price yet
    const { rows, unchanged } = planPriceRows([p('1'), p('2', { price: 4.5, regularPrice: 5, onSale: true }), p('3')], ids, latest);
    assert.deepEqual(rows.map((r) => r.listing_id), [12, 13]);
    assert.equal(unchanged, 1);
  });

  it('running the same data twice creates no duplicates', () => {
    const products = [p('1'), p('2', { price: 2 })];
    const first = planPriceRows(products, ids, new Map());
    // What the database holds after the first run:
    const latest = new Map(first.rows.map((r) => [r.listing_id, values(r.price, r.regular_price, r.on_sale)]));
    const second = planPriceRows(products, ids, latest);
    assert.equal(first.rows.length, 2);
    assert.deepEqual(second.rows, []);
    assert.equal(second.unchanged, 2);
  });

  it('fills in source, observed date and the sale end date (as a date)', () => {
    const { rows } = planPriceRows([p('1', { saleValidTo: '2026-12-31T23:59:59' })], ids, new Map());
    assert.deepEqual(rows[0], {
      listing_id: 11, price: 3.1, regular_price: 3.1, on_sale: false,
      sale_valid_to: '2026-12-31', source: 'scraper', observed_at: TUE,
    });
  });

  it('fails loudly if a product has no saved Listing', () => {
    assert.throws(() => planPriceRows([p('99')], ids, new Map()), /No Listing id for amko:99/);
  });
});

describe('Listings', () => {
  it('unmatched products still become Listings, with missing values as null', () => {
    const row = toListingRow({ store: 'bingo', id: '7', name: 'Američka salata, kg', price: 7.95, query: 'trgovina', scrapedAt: TUE });
    assert.equal(row.store_id, 'bingo');
    assert.equal(row.external_id, '7');
    assert.equal(row.name, 'Američka salata, kg');
    assert.equal(row.sku, null);
    assert.equal(row.barcode, null);
    assert.equal(row.last_checked_at, TUE);
    assert.deepEqual(row.queries, ['trgovina']);
  });

  it('keeps every basket category the product was found under', () => {
    assert.deepEqual(toListingRow(p('1', { queries: ['mlijeko', 'jogurt'] })).queries, ['mlijeko', 'jogurt']);
  });

  it('uses the first image when there is no main image', () => {
    assert.equal(toListingRow(p('1', { imageUrls: ['a.png', 'b.png'] })).image_url, 'a.png');
  });
});

describe('older data never overwrites newer data', () => {
  const stored = new Map([['1', { id: 11, last_checked_at: TUE }]]);

  it('skips products older than the stored Listing', () => {
    assert.deepEqual(notOlderThanStored([p('1', { scrapedAt: MON })], stored), []);
  });

  it('keeps the same age (so a stopped run can be finished) and newer data', () => {
    const wed = '2026-12-09T10:00:00.000Z';
    assert.equal(notOlderThanStored([p('1', { scrapedAt: TUE })], stored).length, 1);
    assert.equal(notOlderThanStored([p('1', { scrapedAt: wed })], stored).length, 1);
  });

  it('always keeps products never seen before', () => {
    assert.equal(notOlderThanStored([p('2', { scrapedAt: MON })], stored).length, 1);
  });
});

describe('batches', () => {
  it('splits rows into groups', () => {
    assert.deepEqual(chunk([1, 2, 3, 4, 5], 2), [[1, 2], [3, 4], [5]]);
    assert.deepEqual(chunk([], 2), []);
  });
});
