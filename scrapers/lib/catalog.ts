// Turns the raw store files into one catalog: categories, package sizes,
// price per kg / l / piece, comparison groups (variantKey) and product matching.
//
// The catalog is organised like future database tables (stores, products,
// listings, prices), so it can later be imported into Supabase. Today it is
// only written to local JSON files.

import path from 'node:path';
import { CATEGORIES, type Category } from '../basket.ts';
import { MATCH_THRESHOLDS, validateThresholds, type MatchThresholds } from '../config.ts';
import type { RawProduct } from '../stores/types.ts';
import { checkBarcode } from './barcode.ts';
import { readJson, writeJson } from './io.ts';
import { EMPTY_MAPPINGS, matchListings, type ConfirmedMappings, type MatchListing, type MatchMethod, type ReviewItem } from './matching.ts';
import type { Brand } from './brands.ts';
import { detectBrand, nameTokens, normalizeText } from './normalize.ts';
import { parseSize, sizeKey, type PackageSize } from './size.ts';

export const CATALOG_SCHEMA_VERSION = 1;
const UNKNOWN = 'nepoznato';

/** Size as stored in the catalog. */
export type CatalogSize = Pick<PackageSize, 'label' | 'packCount' | 'each' | 'eachUnit' | 'variableWeight'>;

/** One product in one store. */
export interface Listing {
  id: string; // "<store>:<storeProductId>"
  store: string;
  storeProductId: string;
  storeSku: string | null; // store article code, NOT a barcode
  barcode: string | null; // valid EAN/GTIN or null
  originalName: string;
  url: string | null;
  imageUrl: string | null;
  image: string | null;
  storeCategory: string | null;
  queries: string[];
  category: string;
  brand: string | null;
  attrs: Record<string, string>;
  variantKey: string;
  size: CatalogSize | null;
  productId: string;
  matchMethod: MatchMethod;
}

/** One real product (the same item across stores). */
export interface Product {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  variantKey: string;
  attrs: Record<string, string>;
  size: CatalogSize | null;
  barcode: string | null;
  listingIds: string[];
}

/** One observed price of a listing. */
export interface Price {
  listingId: string;
  price: number;
  regularPrice: number | null;
  onSale: boolean;
  saleValidTo: string | null;
  inStock: boolean | null;
  unitPrice: number | null;
  unitPriceLabel: string | null;
  scrapedAt: string;
}

export interface Catalog {
  schemaVersion: number;
  generatedAt: string;
  currency: 'BAM';
  stores: { id: string; name: string; url: string }[];
  categories: { id: string; name: string; attrs: string[]; count: number }[];
  products: Product[];
  listings: Listing[];
  prices: Price[];
}

export interface BuildInput {
  /** Raw products per store id. */
  raw: Record<string, RawProduct[]>;
  stores: Record<string, { name: string; url: string }>;
  mappings?: ConfirmedMappings;
  thresholds?: MatchThresholds;
  /** Known brands. Default: the built-in list in brands.ts; `npm run match` passes the `brands` table. */
  brands?: Brand[];
  /**
   * Brands an Admin chose (ticket 20), by listing id ("store:id"). A name is that brand;
   * null is "no brand, on purpose". These win over what the name says.
   */
  brandOverrides?: Record<string, string | null>;
  generatedAt: string;
}

export interface BuildOutput {
  catalog: Catalog;
  reviewQueue: ReviewItem[];
  warnings: string[];
}

/** Which basket category a product belongs to (same rules as the original build.js). */
export function classify(name: string, store: string, query: string): Category | undefined {
  const hits = CATEGORIES.filter((c) => c.match.test(name) && !c.exclude?.test(name));
  const listed = CATEGORIES.find((c) => c.id === query);
  if (hits.length) return listed && hits.includes(listed) ? listed : hits[0]; // prefer the category the store listed it under
  const src = listed?.sources[store];
  if (listed && src && !src.search && !listed.exclude?.test(name)) return listed; // trust the store's own category
  return undefined;
}

export function buildCatalog(input: BuildInput): BuildOutput {
  const thresholds = validateThresholds(input.thresholds ?? MATCH_THRESHOLDS);
  const warnings: string[] = [];
  const listings: Omit<Listing, 'productId' | 'matchMethod'>[] = [];
  const prices: Price[] = [];
  const matchInput: MatchListing[] = [];

  for (const store of Object.keys(input.stores)) {
    const seen = new Set<string>();
    for (const r of input.raw[store] ?? []) {
      // Skip unusable records instead of crashing.
      if (!r.id || !r.name?.trim() || !(Number.isFinite(r.price) && r.price > 0)) {
        warnings.push(`${store}: skipped incomplete record id="${r.id ?? ''}" name="${r.name ?? ''}"`);
        continue;
      }
      const id = `${store}:${r.id}`;
      if (seen.has(id)) {
        warnings.push(`${id}: duplicate record – kept the first`);
        continue;
      }
      seen.add(id);

      const queries = r.queries?.length ? r.queries : [r.query];
      const cat = classify(r.name, store, queries[0]);
      const size = parseSize(r.name, r.unitOfMeasurement);
      const attrs: Record<string, string> = {};
      if (cat) for (const [k, fn] of Object.entries(cat.attrs)) attrs[k] = fn(r.name) ?? UNKNOWN;
      if (size) attrs['pakovanje'] = size.label;
      const variantKey = cat ? [cat.id, ...Object.keys(cat.attrs).map((k) => `${k}=${attrs[k]}`)].join('|') : 'ostalo';

      let barcode: string | null = null;
      let gtin14: string | null = null;
      if (r.barcode != null && r.barcode !== '') {
        const check = checkBarcode(r.barcode);
        if (check.valid) {
          barcode = String(r.barcode).replace(/[\s-]/g, '');
          gtin14 = check.gtin14;
        } else {
          warnings.push(`${id}: barcode "${r.barcode}" ignored (${check.reason})`);
        }
      }

      const forced = input.brandOverrides?.[id];
      const brand =
        forced === undefined
          ? detectBrand(r.name, input.brands)
          : forced === null
            ? null
            : { name: forced, alias: normalizeText(forced) };
      listings.push({
        id,
        store,
        storeProductId: r.id,
        storeSku: r.sku || null,
        barcode,
        originalName: r.name,
        url: r.url ?? null,
        imageUrl: r.imageUrl ?? null,
        image: r.image ?? null,
        storeCategory: r.storeCategory || null,
        queries,
        category: cat?.id ?? 'ostalo',
        brand: brand?.name ?? null,
        attrs,
        variantKey,
        size: size ? { label: size.label, packCount: size.packCount, each: size.each, eachUnit: size.eachUnit, variableWeight: size.variableWeight } : null,
      });
      prices.push({
        listingId: id,
        price: r.price,
        regularPrice: r.regularPrice ?? null,
        onSale: r.onSale ?? false,
        saleValidTo: r.saleValidTo ?? null,
        inStock: r.inStock ?? null,
        unitPrice: size?.qty ? Math.round((r.price / size.qty) * 100) / 100 : null,
        unitPriceLabel: size ? `KM/${size.unit}` : null,
        scrapedAt: r.scrapedAt,
      });
      matchInput.push({
        listingId: id,
        store,
        name: r.name,
        category: cat?.id ?? 'ostalo',
        brand: brand?.name ?? null,
        sizeKey: sizeKey(size),
        // only the variant attributes; the size is compared separately
        attrsKey: cat ? Object.keys(cat.attrs).map((k) => `${k}=${attrs[k]}`).join('|') : '',
        tokens: nameTokens(r.name, brand?.alias),
        gtin14,
      });
    }
  }

  const match = matchListings(matchInput, input.mappings ?? EMPTY_MAPPINGS, thresholds);
  warnings.push(...match.warnings);

  const finalListings: Listing[] = listings.map((l) => ({ ...l, productId: match.productIdOf.get(l.id)!, matchMethod: match.methodOf.get(l.id)! }));

  const productMap = new Map<string, Product>();
  for (const l of finalListings) {
    const p = productMap.get(l.productId);
    if (p) {
      p.listingIds.push(l.id);
      continue;
    }
    productMap.set(l.productId, {
      id: l.productId,
      name: l.originalName,
      brand: l.brand,
      category: l.category,
      variantKey: l.variantKey,
      attrs: l.attrs,
      size: l.size,
      barcode: l.productId.startsWith('gtin:') ? l.productId.slice(5) : null,
      listingIds: [l.id],
    });
  }
  const products = [...productMap.values()].sort((a, b) => a.id.localeCompare(b.id));

  const categories = [...CATEGORIES, { id: 'ostalo', name: 'Nekategorizirano', attrs: {} }]
    .map((c) => ({
      id: c.id,
      name: c.name,
      attrs: [...Object.keys(c.attrs), 'pakovanje'],
      count: finalListings.filter((l) => l.category === c.id).length,
    }))
    .filter((c) => c.count);

  return {
    catalog: {
      schemaVersion: CATALOG_SCHEMA_VERSION,
      generatedAt: input.generatedAt,
      currency: 'BAM',
      stores: Object.entries(input.stores).map(([id, s]) => ({ id, ...s })),
      categories,
      products,
      listings: finalListings,
      prices,
    },
    reviewQueue: match.review,
    warnings,
  };
}

/** Read and check mappings/confirmed.json. A missing file means "no mappings yet". */
export async function readMappings(file: string): Promise<ConfirmedMappings> {
  const m = await readJson<Partial<ConfirmedMappings>>(file, EMPTY_MAPPINGS);
  const sameAs = m.sameAs ?? [];
  const notSame = m.notSame ?? [];
  const bad = [
    ...sameAs.filter((x) => typeof x?.listing !== 'string' || typeof x?.sameAs !== 'string'),
    ...notSame.filter((x) => typeof x?.a !== 'string' || typeof x?.b !== 'string'),
  ];
  if (!Array.isArray(sameAs) || !Array.isArray(notSame) || bad.length) {
    throw new Error(`${file}: every "sameAs" entry needs "listing" and "sameAs", every "notSame" entry needs "a" and "b" (ids like "tropic:202481")`);
  }
  return { sameAs, notSame };
}

/** Read <dataDir>/raw/*.json, build, write catalog.json and review-queue.json. */
export async function buildFromDisk(options: {
  dataDir: string;
  mappingsFile: string;
  stores: Record<string, { name: string; url: string }>;
  thresholds?: MatchThresholds;
  generatedAt?: string;
}): Promise<BuildOutput & { missingStores: string[] }> {
  const raw: Record<string, RawProduct[]> = {};
  const missingStores: string[] = [];
  for (const store of Object.keys(options.stores)) {
    const file = path.join(options.dataDir, 'raw', `${store}.json`);
    const data = await readJson<RawProduct[] | null>(file, null);
    if (data === null) missingStores.push(store);
    else if (!Array.isArray(data)) throw new Error(`${file} is not a list of products`);
    else raw[store] = data;
  }
  const result = buildCatalog({
    raw,
    stores: options.stores,
    mappings: await readMappings(options.mappingsFile),
    thresholds: options.thresholds,
    generatedAt: options.generatedAt ?? new Date().toISOString(),
  });
  await writeJson(path.join(options.dataDir, 'catalog.json'), result.catalog);
  await writeJson(path.join(options.dataDir, 'review-queue.json'), result.reviewQueue);
  return { ...result, missingStores };
}
