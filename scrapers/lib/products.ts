import type { ConfirmedMappings, ReviewItem } from './matching.ts';

export const listingKey = (store: string, externalId: string) => `${store}:${externalId}`;

export function scrapedListingsOnly<T extends { origin: string }>(listings: T[]): T[] {
  return listings.filter((listing) => listing.origin === 'scraper');
}

export const pairKey = (x: number, y: number) => (x < y ? `${x}|${y}` : `${y}|${x}`);

export interface DecisionRow {
  listing_a: number;
  listing_b: number;
  decision: 'same' | 'not_same';
}

export interface ProductData {
  name: string;
  brand: string | null;
  category: string;
  variant_key: string;
  attrs: Record<string, string>;
  size_label: string | null;
  barcode: string | null;
}

export interface ProductGroup {
  key: string;
  listingIds: number[];
  data: ProductData;
}

export function decisionsToMappings(decisions: DecisionRow[], keyOf: Map<number, string>): ConfirmedMappings {
  const mappings: ConfirmedMappings = { sameAs: [], notSame: [] };
  for (const d of decisions) {
    const a = keyOf.get(d.listing_a), b = keyOf.get(d.listing_b);
    if (!a || !b) continue;
    if (d.decision === 'same') mappings.sameAs.push({ listing: a, sameAs: b });
    else mappings.notSame.push({ a, b });
  }
  return mappings;
}

export function assignProductIds(groups: ProductGroup[], currentProductOf: Map<number, number | null>): Map<string, number | null> {
  const candidates: { group: string; product: number; votes: number }[] = [];
  for (const g of groups) {
    const votes = new Map<number, number>();
    for (const id of g.listingIds) {
      const product = currentProductOf.get(id);
      if (product != null) votes.set(product, (votes.get(product) ?? 0) + 1);
    }
    for (const [product, n] of votes) candidates.push({ group: g.key, product, votes: n });
  }

  candidates.sort((p, q) => q.votes - p.votes || p.product - q.product || p.group.localeCompare(q.group));

  const assigned = new Map<string, number | null>();
  const taken = new Set<number>();
  for (const c of candidates) {
    if (assigned.has(c.group) || taken.has(c.product)) continue;
    assigned.set(c.group, c.product);
    taken.add(c.product);
  }
  for (const g of groups) if (!assigned.has(g.key)) assigned.set(g.key, null);
  return assigned;
}

export function listingChanges(
  groups: ProductGroup[],
  productIdOf: Map<string, number>,
  currentProductOf: Map<number, number | null>,
): { listing_id: number; product_id: number }[] {
  const changes: { listing_id: number; product_id: number }[] = [];
  for (const g of groups) {
    const product = productIdOf.get(g.key);
    if (product === undefined) throw new Error(`No product id for group ${g.key}`);
    for (const id of g.listingIds) if ((currentProductOf.get(id) ?? null) !== product) changes.push({ listing_id: id, product_id: product });
  }
  return changes;
}

export interface StoredBrand {
  brand: string | null;
  brand_source: string;
}

export function keepAdminBrands(
  groups: ProductGroup[],
  assigned: Map<string, number | null>,
  stored: Map<number, StoredBrand>,
): ProductGroup[] {
  return groups.map((g) => {
    const id = assigned.get(g.key);
    const kept = id == null ? undefined : stored.get(id);
    return kept && kept.brand_source !== 'auto' ? { ...g, data: { ...g.data, brand: kept.brand } } : g;
  });
}

export function keepStoredBarcodes(
  groups: ProductGroup[],
  assigned: Map<string, number | null>,
  stored: Map<number, string | null>,
): ProductGroup[] {
  return groups.map((g) => {
    const id = assigned.get(g.key);
    const kept = id == null ? null : stored.get(id) ?? null;
    return g.data.barcode === null && kept !== null ? { ...g, data: { ...g.data, barcode: kept } } : g;
  });
}

export function productDataChanged(stored: ProductData, next: ProductData): boolean {
  return (
    stored.name !== next.name ||
    stored.brand !== next.brand ||
    stored.category !== next.category ||
    stored.variant_key !== next.variant_key ||
    stored.size_label !== next.size_label ||
    stored.barcode !== next.barcode ||
    JSON.stringify(sortKeys(stored.attrs)) !== JSON.stringify(sortKeys(next.attrs))
  );
}

function sortKeys(o: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(o).sort(([a], [b]) => a.localeCompare(b)));
}

export interface ReviewRow {
  listing_a: number;
  listing_b: number;
  score: number;
  reason: string;
}

export function reviewRows(review: ReviewItem[], idOf: Map<string, number>, decided: Set<string>): ReviewRow[] {
  const rows = new Map<string, ReviewRow>();
  for (const r of review) {
    const x = idOf.get(r.a), y = idOf.get(r.b);
    if (x === undefined || y === undefined) continue;
    const key = pairKey(x, y);
    if (decided.has(key) || rows.has(key)) continue;
    rows.set(key, { listing_a: Math.min(x, y), listing_b: Math.max(x, y), score: r.score, reason: r.reason });
  }
  return [...rows.values()];
}

export function reviewDiff(
  stored: (ReviewRow & { id: number })[],
  next: ReviewRow[],
): { add: ReviewRow[]; removeIds: number[] } {
  const nextKeys = new Set(next.map((r) => pairKey(r.listing_a, r.listing_b)));
  const storedKeys = new Set(stored.map((r) => pairKey(r.listing_a, r.listing_b)));
  return {
    add: next.filter((r) => !storedKeys.has(pairKey(r.listing_a, r.listing_b))),
    removeIds: stored.filter((r) => !nextKeys.has(pairKey(r.listing_a, r.listing_b))).map((r) => r.id),
  };
}

export interface DecisionImport {
  listing_a: number;
  listing_b: number;
  decision: 'same' | 'not_same';
  note: string | null;
}

export function mappingsToDecisions(
  mappings: { sameAs: { listing: string; sameAs: string; note?: string }[]; notSame: { a: string; b: string; note?: string }[] },
  idOf: Map<string, number>,
): { rows: DecisionImport[]; missing: string[] } {
  const rows = new Map<string, DecisionImport>();
  const missing: string[] = [];
  const add = (a: string, b: string, decision: 'same' | 'not_same', note?: string) => {
    const x = idOf.get(a), y = idOf.get(b);
    if (x === undefined || y === undefined) {
      missing.push(`${a} / ${b}`);
      return;
    }
    rows.set(pairKey(x, y), { listing_a: Math.min(x, y), listing_b: Math.max(x, y), decision, note: note ?? null });
  };
  for (const m of mappings.sameAs) add(m.listing, m.sameAs, 'same', m.note);
  for (const m of mappings.notSame) add(m.a, m.b, 'not_same', m.note);
  return { rows: [...rows.values()], missing };
}
