import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCatalog } from '../lib/catalog.ts';
import {
  assignProductIds,
  decisionsToMappings,
  keepAdminBrands,
  keepStoredBarcodes,
  listingChanges,
  mappingsToDecisions,
  pairKey,
  productDataChanged,
  reviewDiff,
  reviewRows,
  scrapedListingsOnly,
  type DecisionRow,
  type ProductData,
  type ProductGroup,
} from '../lib/products.ts';
import type { RawProduct } from '../stores/types.ts';

const data = (name: string, over: Partial<ProductData> = {}): ProductData => ({
  name, brand: null, category: 'ostalo', variant_key: 'ostalo', attrs: {}, size_label: null, barcode: null, ...over,
});
const group = (key: string, listingIds: number[]): ProductGroup => ({ key, listingIds, data: data(key) });
const current = (entries: [number, number | null][]) => new Map(entries);

describe('product ids stay the same between runs', () => {
  it('a group keeps the product its Listings already have', () => {
    const ids = assignProductIds([group('g', [1, 2])], current([[1, 7], [2, 7]]));
    assert.equal(ids.get('g'), 7);
  });

  it('a new group gets null, which means "create a new product"', () => {
    const ids = assignProductIds([group('old', [1]), group('new', [2])], current([[1, 7], [2, null]]));
    assert.equal(ids.get('old'), 7);
    assert.equal(ids.get('new'), null);
  });

  it('a new Listing joining a group takes the group\'s product', () => {
    // Bingo (3) joins Amko (1) and Tropic (2), which already share product 7.
    const ids = assignProductIds([group('g', [1, 2, 3])], current([[1, 7], [2, 7], [3, null]]));
    assert.equal(ids.get('g'), 7);
    const changes = listingChanges([group('g', [1, 2, 3])], new Map([['g', 7]]), current([[1, 7], [2, 7], [3, null]]));
    assert.deepEqual(changes, [{ listing_id: 3, product_id: 7 }]);
  });

  it('when members disagree, the product most of them have wins', () => {
    const ids = assignProductIds([group('g', [1, 2, 3])], current([[1, 9], [2, 7], [3, 7]]));
    assert.equal(ids.get('g'), 7);
  });

  it('a split group: the bigger part keeps the old product, the other part gets a new one', () => {
    // 1, 2 and 3 were all product 12; an Admin said 3 is different.
    const ids = assignProductIds([group('a', [1, 2]), group('b', [3])], current([[1, 12], [2, 12], [3, 12]]));
    assert.equal(ids.get('a'), 12);
    assert.equal(ids.get('b'), null);
  });

  it('gives the same answer every time (ties go to the older product id)', () => {
    const groups = [group('g', [1, 2])];
    const now = current([[1, 9], [2, 4]]);
    assert.equal(assignProductIds(groups, now).get('g'), 4);
    assert.equal(assignProductIds(groups, now).get('g'), 4);
  });

  it('running twice with the result of the first run changes nothing', () => {
    const groups = [group('a', [1, 2]), group('b', [3])];
    const first = new Map([['a', 100], ['b', 101]]);
    const afterFirst = current([[1, 100], [2, 100], [3, 101]]);
    const ids = assignProductIds(groups, afterFirst);
    assert.deepEqual([...ids], [...first]);
    assert.deepEqual(listingChanges(groups, first, afterFirst), []);
  });
});

describe('product details', () => {
  it('only reports a change when a field really changed', () => {
    const stored = data('Mlijeko', { attrs: { a: '1', b: '2' } });
    assert.equal(productDataChanged(stored, data('Mlijeko', { attrs: { b: '2', a: '1' } })), false);
    assert.equal(productDataChanged(stored, data('Mlijeko', { attrs: { a: '1', b: '3' } })), true);
    assert.equal(productDataChanged(stored, data('Mlijeko 1 l', { attrs: { a: '1', b: '2' } })), true);
  });
});

// The real matcher with listings that only a person can decide on (the brand is unknown in one name).
const raw = (store: string, id: string, name: string): RawProduct => ({ store, id, name, price: 2, query: 'secer', queries: ['secer'], scrapedAt: '' });
const sugar = {
  amko: [raw('amko', '1', 'Šećer sitni Agragold 5kg')],
  tropic: [raw('tropic', '2', 'Secer sitni 5 kg')],
};
const stores = { amko: { name: 'Amko', url: '' }, tropic: { name: 'Tropic', url: '' } };
const idOf = new Map([['amko:1', 10], ['tropic:2', 20]]);
const keyOf = new Map([[10, 'amko:1'], [20, 'tropic:2']]);
const runMatcher = (decisions: DecisionRow[]) =>
  buildCatalog({ raw: sugar, stores, mappings: decisionsToMappings(decisions, keyOf), generatedAt: '' });

describe('admin decisions are reused and never asked again', () => {
  it('without a decision, the uncertain pair goes to the review list', () => {
    const { reviewQueue } = runMatcher([]);
    assert.deepEqual(reviewRows(reviewQueue, idOf, new Set()).map((r) => [r.listing_a, r.listing_b]), [[10, 20]]);
  });

  it('a "same" decision links the two Listings and removes the pair from review', () => {
    const decisions: DecisionRow[] = [{ listing_a: 10, listing_b: 20, decision: 'same' }];
    const { catalog, reviewQueue } = runMatcher(decisions);
    assert.equal(catalog.products.length, 1);
    assert.deepEqual(reviewRows(reviewQueue, idOf, new Set([pairKey(10, 20)])), []);
  });

  it('a "not_same" decision keeps them apart and is not reviewed again', () => {
    const decisions: DecisionRow[] = [{ listing_a: 10, listing_b: 20, decision: 'not_same' }];
    const { catalog, reviewQueue } = runMatcher(decisions);
    assert.equal(catalog.products.length, 2);
    assert.deepEqual(reviewRows(reviewQueue, idOf, new Set([pairKey(10, 20)])), []);
  });

  it('a decided pair is left out even if the matcher suggests it again', () => {
    const review = [{ a: 'amko:1', b: 'tropic:2', nameA: '', nameB: '', score: 0.8, reason: 'similar' }];
    assert.deepEqual(reviewRows(review, idOf, new Set([pairKey(20, 10)])), []);
  });
});

describe('unmatched Listings are kept', () => {
  it('a Listing that matches nothing still becomes its own product', () => {
    const { catalog } = buildCatalog({
      raw: { amko: [raw('amko', '1', 'Šećer sitni Agragold 5kg'), raw('amko', '3', 'Potpuno drugi proizvod')] },
      stores: { amko: stores.amko },
      generatedAt: '',
    });
    assert.equal(catalog.products.length, 2);
    assert.deepEqual(catalog.products.flatMap((p) => p.listingIds).sort(), ['amko:1', 'amko:3']);
  });
});

describe('review list refresh', () => {
  it('adds new pairs and removes pairs the matcher no longer finds', () => {
    const stored = [{ id: 1, listing_a: 10, listing_b: 20, score: 0.8, reason: 'x' }, { id: 2, listing_a: 30, listing_b: 40, score: 0.8, reason: 'y' }];
    const next = [{ listing_a: 10, listing_b: 20, score: 0.8, reason: 'x' }, { listing_a: 50, listing_b: 60, score: 0.75, reason: 'z' }];
    const { add, removeIds } = reviewDiff(stored, next);
    assert.deepEqual(add.map((r) => r.listing_a), [50]);
    assert.deepEqual(removeIds, [2]);
  });

  it('the same list twice: nothing to add or remove', () => {
    const stored = [{ id: 1, listing_a: 10, listing_b: 20, score: 0.8, reason: 'x' }];
    assert.deepEqual(reviewDiff(stored, [{ listing_a: 10, listing_b: 20, score: 0.8, reason: 'x' }]), { add: [], removeIds: [] });
  });
});

describe('importing confirmed.json', () => {
  it('turns pairs into decisions with the smaller Listing id first', () => {
    const { rows, missing } = mappingsToDecisions(
      { sameAs: [{ listing: 'tropic:2', sameAs: 'amko:1', note: 'checked' }], notSame: [] },
      idOf,
    );
    assert.deepEqual(rows, [{ listing_a: 10, listing_b: 20, decision: 'same', note: 'checked' }]);
    assert.deepEqual(missing, []);
  });

  it('reports pairs whose Listings are not in Supabase', () => {
    const { rows, missing } = mappingsToDecisions({ sameAs: [{ listing: 'amko:1', sameAs: 'tropic:999' }], notSame: [] }, idOf);
    assert.deepEqual(rows, []);
    assert.deepEqual(missing, ['amko:1 / tropic:999']);
  });
});

describe('listings the matcher reads (ticket 14)', () => {
  it('keeps only scraped Listings, so approved submissions keep their Product', () => {
    const listings = [
      { id: 1, origin: 'scraper' },
      { id: 2, origin: 'submission' },
      { id: 3, origin: 'admin' },
      { id: 4, origin: 'scraper' },
    ];
    assert.deepEqual(
      scrapedListingsOnly(listings).map((l) => l.id),
      [1, 4],
    );
  });
});

describe('brands given to the matcher', () => {
  const one = { amko: [raw('amko', '1', 'Šećer sitni Pomorze 1 kg')] };
  const brandOf = (brands?: { name: string; aliases: string[] }[]) =>
    buildCatalog({ raw: one, stores, brands, generatedAt: '' }).catalog.products[0].brand;

  it('uses the list it gets (the brands table) instead of the built-in one', () => {
    assert.equal(brandOf([{ name: 'Pomorze', aliases: ['pomorze'] }]), 'Pomorze');
  });

  it('knows no brand that is not in that list', () => {
    assert.equal(brandOf([{ name: 'Agragold', aliases: ['agragold'] }]), null);
  });

  it('uses the built-in list when it gets none', () => {
    const agragold = { amko: [raw('amko', '1', 'Šećer sitni Agragold 1 kg')] };
    assert.equal(buildCatalog({ raw: agragold, stores, generatedAt: '' }).catalog.products[0].brand, 'Agragold');
  });
});

describe('brands chosen by an Admin', () => {
  const one = { amko: [raw('amko', '1', 'Šećer sitni Agragold 1 kg')] };
  const brandOf = (brandOverrides: Record<string, string | null>) =>
    buildCatalog({ raw: one, stores, brandOverrides, generatedAt: '' }).catalog.products[0].brand;

  it('a chosen brand replaces what the name says', () => {
    assert.equal(brandOf({ 'amko:1': 'Pomorze' }), 'Pomorze');
  });

  it('"no brand, on purpose" stays without a brand even when the name has a known one', () => {
    assert.equal(brandOf({ 'amko:1': null }), null);
  });

  it('other listings still get the brand from their name', () => {
    assert.equal(brandOf({ 'amko:99': 'Pomorze' }), 'Agragold');
  });

  it('a chosen brand lets two stores match, as a known brand does', () => {
    const raw2 = {
      amko: [raw('amko', '1', 'Šećer sitni Pomorze 5kg')],
      tropic: [raw('tropic', '2', 'Secer sitni 5 kg')],
    };
    const products = (brandOverrides: Record<string, string>) =>
      buildCatalog({ raw: raw2, stores, brands: [], brandOverrides, generatedAt: '' }).catalog.products.length;
    assert.equal(products({}), 2); // the second name has no brand: not matched automatically
    assert.equal(products({ 'amko:1': 'Pomorze', 'tropic:2': 'Pomorze' }), 1);
  });
});

describe('a brand chosen by an Admin survives the next match run', () => {
  const groups = [group('g1', [1]), group('g2', [2])].map((g) => ({ ...g, data: { ...g.data, brand: 'Detected' } }));
  const assigned = new Map<string, number | null>([['g1', 10], ['g2', null]]);

  it('keeps the stored brand of a product an Admin set', () => {
    const stored = new Map([[10, { brand: 'Pomorze', brand_source: 'admin' }]]);
    assert.equal(keepAdminBrands(groups, assigned, stored)[0].data.brand, 'Pomorze');
  });

  it('keeps "no brand, on purpose" (a stored null)', () => {
    const stored = new Map([[10, { brand: null, brand_source: 'none' }]]);
    assert.equal(keepAdminBrands(groups, assigned, stored)[0].data.brand, null);
  });

  it('lets the matcher set the brand of an ordinary product, and of a new one', () => {
    const stored = new Map([[10, { brand: 'Old', brand_source: 'auto' }]]);
    const result = keepAdminBrands(groups, assigned, stored);
    assert.equal(result[0].data.brand, 'Detected');
    assert.equal(result[1].data.brand, 'Detected');
  });

  it('does not change the groups it is given', () => {
    const stored = new Map([[10, { brand: 'Pomorze', brand_source: 'admin' }]]);
    keepAdminBrands(groups, assigned, stored);
    assert.equal(groups[0].data.brand, 'Detected');
  });
});

describe('a barcode an Admin typed survives the next match run', () => {
  const groups = [group('g1', [1]), group('g2', [2]), group('g3', [3])];
  groups[2].data.barcode = '96385074'; // found by the matcher in the Listings
  const assigned = new Map<string, number | null>([['g1', 10], ['g2', null], ['g3', 11]]);

  it('keeps the stored barcode when the matcher found none', () => {
    const stored = new Map([[10, '3870281009576']]);
    assert.equal(keepStoredBarcodes(groups, assigned, stored)[0].data.barcode, '3870281009576');
  });

  it('lets a barcode the matcher found win over the stored one', () => {
    const stored = new Map([[11, '3870281009576']]);
    assert.equal(keepStoredBarcodes(groups, assigned, stored)[2].data.barcode, '96385074');
  });

  it('leaves a new product and a product without a stored barcode as they are', () => {
    const stored = new Map<number, string | null>([[10, null]]);
    const result = keepStoredBarcodes(groups, assigned, stored);
    assert.equal(result[0].data.barcode, null);
    assert.equal(result[1].data.barcode, null);
  });

  it('does not change the groups it is given', () => {
    keepStoredBarcodes(groups, assigned, new Map([[10, '3870281009576']]));
    assert.equal(groups[0].data.barcode, null);
  });
});
