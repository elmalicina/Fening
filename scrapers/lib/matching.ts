import type { MatchThresholds } from '../config.ts';
import { diceSimilarity } from './normalize.ts';

export interface MatchListing {
  listingId: string;
  store: string;
  name: string;
  category: string;
  brand: string | null;
  sizeKey: string | null;
  attrsKey: string;
  tokens: string[];
  gtin14: string | null;
}

export interface ConfirmedMappings {
  sameAs: { listing: string; sameAs: string; note?: string }[];
  notSame: { a: string; b: string; note?: string }[];
}

export type MatchMethod = 'confirmed' | 'barcode' | 'name-exact' | 'name-fuzzy' | 'single';

export interface ReviewItem {
  a: string;
  b: string;
  nameA: string;
  nameB: string;
  score: number;
  reason: string;
}

export interface MatchResult {
  productIdOf: Map<string, string>;
  methodOf: Map<string, MatchMethod>;
  review: ReviewItem[];
  warnings: string[];
}

export const EMPTY_MAPPINGS: ConfirmedMappings = { sameAs: [], notSame: [] };

export function matchListings(listings: MatchListing[], mappings: ConfirmedMappings, thresholds: MatchThresholds): MatchResult {
  const byId = new Map(listings.map((l) => [l.listingId, l]));
  const warnings: string[] = [];
  const review: ReviewItem[] = [];
  const methodOf = new Map<string, MatchMethod>();

  const parent = new Map(listings.map((l) => [l.listingId, l.listingId]));
  const root = (id: string): string => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r)!;
    parent.set(id, r);
    return r;
  };
  const members = new Map(listings.map((l) => [l.listingId, [l.listingId]]));
  const storesOf = (r: string) => new Set(members.get(r)!.map((id) => byId.get(id)!.store));

  const isNotSame = (x: string, y: string) => {
    const rx = root(x), ry = root(y);
    return mappings.notSame.some((n) => {
      if (!byId.has(n.a) || !byId.has(n.b)) return false;
      const ra = root(n.a), rb = root(n.b);
      return (ra === rx && rb === ry) || (ra === ry && rb === rx);
    });
  };

  const link = (x: string, y: string, method: MatchMethod): boolean => {
    const rx = root(x), ry = root(y);
    if (rx === ry) return true;
    if (isNotSame(x, y)) return false;
    const [keep, drop] = rx < ry ? [rx, ry] : [ry, rx];
    parent.set(drop, keep);
    members.set(keep, [...members.get(keep)!, ...members.get(drop)!]);
    members.delete(drop);
    for (const id of [x, y]) if (!methodOf.has(id)) methodOf.set(id, method);
    return true;
  };

  const addReview = (a: MatchListing, b: MatchListing, score: number, reason: string) => {
    const [p, q] = a.listingId < b.listingId ? [a, b] : [b, a];
    review.push({ a: p.listingId, b: q.listingId, nameA: p.name, nameB: q.name, score: round2(score), reason });
  };

  for (const m of mappings.sameAs) {
    const a = byId.get(m.listing), b = byId.get(m.sameAs);
    if (!a || !b) continue;
    if (!link(a.listingId, b.listingId, 'confirmed')) {
      warnings.push(`confirmed mapping ${m.listing} = ${m.sameAs} conflicts with a "notSame" entry – not applied`);
    }
  }

  const byGtin = groupBy(listings.filter((l) => l.gtin14), (l) => l.gtin14!);
  for (const group of byGtin.values()) {
    for (const other of group.slice(1)) {
      const first = group[0];
      if (!link(first.listingId, other.listingId, 'barcode')) continue;
      if (conflicting(first, other)) addReview(first, other, 1, 'same barcode but different size or attributes – check the data');
    }
  }

  const known = listings.filter((l) => l.category !== 'ostalo' && l.brand && l.sizeKey);
  const byKey = groupBy(known, (l) => [l.category, l.brand, l.sizeKey, l.attrsKey, l.tokens.join(' ')].join('|'));
  for (const group of byKey.values()) for (const other of group.slice(1)) link(group[0].listingId, other.listingId, 'name-exact');

  const autoPairs: { a: MatchListing; b: MatchListing; score: number }[] = [];
  for (const group of groupBy(known, (l) => `${l.category}|${l.brand}|${l.sizeKey}`).values()) {
    for (const [a, b] of pairs(group)) {
      if (a.store === b.store || root(a.listingId) === root(b.listingId)) continue;
      const score = diceSimilarity(a.tokens, b.tokens);
      if (score < thresholds.review || isNotSame(a.listingId, b.listingId)) continue;
      if (a.attrsKey !== b.attrsKey) addReview(a, b, score, 'similar name but different attributes (e.g. fat % or type)');
      else if (score >= thresholds.autoMatch) autoPairs.push({ a, b, score });
      else addReview(a, b, score, 'similar name, not sure');
    }
  }
  autoPairs.sort((p, q) => q.score - p.score || p.a.listingId.localeCompare(q.a.listingId) || p.b.listingId.localeCompare(q.b.listingId));
  for (const { a, b, score } of autoPairs) {
    const ra = root(a.listingId), rb = root(b.listingId);
    if (ra === rb) continue;
    const overlap = [...storesOf(ra)].some((s) => storesOf(rb).has(s));
    if (overlap) addReview(a, b, score, 'linking would put two listings of the same store into one product');
    else link(a.listingId, b.listingId, 'name-fuzzy');
  }

  const noBrand = listings.filter((l) => l.category !== 'ostalo' && l.sizeKey && (!l.brand));
  for (const a of noBrand) {
    for (const b of listings) {
      if (b.store === a.store || b.category !== a.category || b.sizeKey !== a.sizeKey) continue;
      if (!b.brand && b.listingId < a.listingId) continue;
      if (root(a.listingId) === root(b.listingId) || isNotSame(a.listingId, b.listingId)) continue;
      const score = diceSimilarity(a.tokens, b.tokens);
      if (score >= thresholds.autoMatch) addReview(a, b, score, 'brand unknown – please confirm');
    }
  }

  const productIdOf = new Map<string, string>();
  for (const ids of members.values()) {
    const sorted = [...ids].sort();
    const gtins = sorted.map((id) => byId.get(id)!.gtin14).filter((g): g is string => !!g).sort();
    if (new Set(gtins).size > 1) warnings.push(`product with listings ${sorted.join(', ')} has different barcodes`);
    const productId = gtins.length ? `gtin:${gtins[0]}` : `p:${sorted[0]}`;
    for (const id of sorted) {
      productIdOf.set(id, productId);
      if (!methodOf.has(id)) methodOf.set(id, 'single');
    }
  }

  const seen = new Set<string>();
  const finalReview = review
    .filter((r) => r.reason.startsWith('same barcode') || productIdOf.get(r.a) !== productIdOf.get(r.b))
    .filter((r) => !seen.has(`${r.a}|${r.b}`) && !!seen.add(`${r.a}|${r.b}`))
    .sort((p, q) => q.score - p.score || p.a.localeCompare(q.a) || p.b.localeCompare(q.b));

  return { productIdOf, methodOf, review: finalReview, warnings };
}

function conflicting(a: MatchListing, b: MatchListing): boolean {
  return (!!a.sizeKey && !!b.sizeKey && a.sizeKey !== b.sizeKey) || a.attrsKey !== b.attrsKey;
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    map.set(k, [...(map.get(k) ?? []), item]);
  }
  return map;
}

function* pairs<T>(items: T[]): Generator<[T, T]> {
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) yield [items[i], items[j]];
}

const round2 = (x: number) => Math.round(x * 100) / 100;
