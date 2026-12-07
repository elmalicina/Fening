import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MATCH_THRESHOLDS, type MatchThresholds } from '../config.ts';
import { EMPTY_MAPPINGS, matchListings, type ConfirmedMappings, type MatchListing, type MatchResult } from '../lib/matching.ts';

// A listing of "Meggle milk 2.8% 1 l"; each test changes only what matters.
const mk = (listingId: string, over: Partial<MatchListing> = {}): MatchListing => ({
  listingId,
  store: listingId.split(':')[0],
  name: listingId,
  category: 'mlijeko',
  brand: 'Meggle',
  sizeKey: '1x1000ml',
  attrsKey: 'masnoća=2.8%',
  tokens: ['2.8%', 'mlijeko'],
  gtin14: null,
  ...over,
});
const run = (ls: MatchListing[], mappings: ConfirmedMappings = EMPTY_MAPPINGS, t: MatchThresholds = MATCH_THRESHOLDS) =>
  matchListings(ls, mappings, t);
const same = (r: MatchResult, a: string, b: string) => r.productIdOf.get(a) === r.productIdOf.get(b);

const TEN = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];

describe('exact matching', () => {
  it('links listings with the same category, brand, size, attributes and words', () => {
    const r = run([mk('tropic:1'), mk('amko:1')]);
    assert.ok(same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.methodOf.get('tropic:1'), 'name-exact');
    assert.equal(r.productIdOf.get('tropic:1'), 'p:amko:1');
  });

  it('links by barcode even when the names differ', () => {
    const gtin14 = '03870000000013';
    const r = run([mk('tropic:1', { tokens: ['secer'], gtin14 }), mk('amko:1', { tokens: ['secer', 'sitni'], brand: null, gtin14 })]);
    assert.ok(same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.methodOf.get('amko:1'), 'barcode');
    assert.equal(r.productIdOf.get('amko:1'), `gtin:${gtin14}`);
  });

  it('confirmed mappings win over everything else', () => {
    const r = run(
      [mk('tropic:1', { brand: null, tokens: ['x'] }), mk('amko:1', { tokens: ['y'] })],
      { sameAs: [{ listing: 'tropic:1', sameAs: 'amko:1' }], notSame: [] },
    );
    assert.ok(same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.methodOf.get('tropic:1'), 'confirmed');
  });

  it('confirmed "notSame" pairs are never linked', () => {
    const r = run([mk('tropic:1'), mk('amko:1')], { sameAs: [], notSame: [{ a: 'amko:1', b: 'tropic:1' }] });
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
  });

  it('ignores mappings for listings that are not in this run', () => {
    const r = run([mk('tropic:1')], { sameAs: [{ listing: 'tropic:1', sameAs: 'amko:999' }], notSame: [] });
    assert.equal(r.productIdOf.get('tropic:1'), 'p:tropic:1');
  });
});

describe('preventing wrong matches', () => {
  it('keeps different brands apart', () => {
    assert.ok(!same(run([mk('tropic:1'), mk('amko:1', { brand: 'Dukat' })]), 'tropic:1', 'amko:1'));
  });

  it('keeps different sizes and multipacks apart', () => {
    const r = run([mk('tropic:1'), mk('amko:1', { sizeKey: '1x500ml' }), mk('bingo:1', { sizeKey: '6x1000ml' })]);
    assert.equal(new Set(r.productIdOf.values()).size, 3);
  });

  it('keeps different flavours apart', () => {
    const r = run([mk('tropic:1', { tokens: ['jagoda', 'jogurt'] }), mk('amko:1', { tokens: ['jogurt', 'vanilija'] })]);
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.review.length, 0); // score 0.5 is below the review threshold
  });

  it('sends conflicting attributes to review instead of linking', () => {
    const r = run([mk('tropic:1'), mk('amko:1', { attrsKey: 'masnoća=3.2%' })]);
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
    assert.match(r.review[0].reason, /different attributes/);
  });

  it('never links automatically when the brand is missing, but suggests it for review', () => {
    const r = run([mk('tropic:1', { brand: null }), mk('amko:1', { brand: null })]);
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.review.length, 1);
    assert.match(r.review[0].reason, /brand unknown/);
  });

  it('never links when the size is missing', () => {
    const r = run([mk('tropic:1', { sizeKey: null }), mk('amko:1', { sizeKey: null })]);
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.review.length, 0);
  });

  it('flags a barcode match whose sizes disagree', () => {
    const gtin14 = '03870000000013';
    const r = run([mk('tropic:1', { gtin14 }), mk('amko:1', { gtin14, sizeKey: '1x500ml' })]);
    assert.ok(same(r, 'tropic:1', 'amko:1'));
    assert.match(r.review[0].reason, /same barcode/);
  });
});

describe('fuzzy matching', () => {
  it('links nearly identical names automatically (score >= autoMatch)', () => {
    const r = run([mk('tropic:1', { tokens: TEN }), mk('amko:1', { tokens: [...TEN, 'k'] })]); // score 0.95
    assert.ok(same(r, 'tropic:1', 'amko:1'));
    assert.equal(r.methodOf.get('amko:1'), 'name-fuzzy');
  });

  it('sends uncertain pairs to review (review <= score < autoMatch)', () => {
    const r = run([mk('tropic:1', { tokens: ['gold', 'kafa', 'mljevena'] }), mk('amko:1', { tokens: ['gold', 'kafa'] })]); // 0.8
    assert.ok(!same(r, 'tropic:1', 'amko:1'));
    assert.deepEqual([r.review[0].score, r.review[0].reason], [0.8, 'similar name, not sure']);
  });

  it('uses the configured thresholds', () => {
    const ls = [mk('tropic:1', { tokens: ['gold', 'kafa', 'mljevena'] }), mk('amko:1', { tokens: ['gold', 'kafa'] })];
    assert.ok(same(run(ls, EMPTY_MAPPINGS, { autoMatch: 0.75, review: 0.5 }), 'tropic:1', 'amko:1'));
  });

  it('never puts two listings of the same store into one product', () => {
    const r = run([
      mk('amko:1', { tokens: TEN }),
      mk('tropic:1', { tokens: [...TEN, 'k'] }),
      mk('tropic:2', { tokens: [...TEN, 'l'] }),
    ]);
    assert.ok(same(r, 'amko:1', 'tropic:1'));
    assert.ok(!same(r, 'tropic:1', 'tropic:2'));
    assert.match(r.review[0].reason, /same store/);
  });
});

describe('duplicates and repeated runs', () => {
  it('treats two identical listings of one store as one product', () => {
    const r = run([mk('tropic:1'), mk('tropic:2')]);
    assert.ok(same(r, 'tropic:1', 'tropic:2'));
  });

  it('gives the same product ids whatever the input order', () => {
    const ls = [mk('tropic:1'), mk('amko:1'), mk('bingo:1', { brand: 'Dukat' }), mk('amko:2', { tokens: TEN })];
    const a = run(ls), b = run([...ls].reverse());
    assert.deepEqual([...a.productIdOf].sort(), [...b.productIdOf].sort());
  });
});
