// Runs the chosen store scrapers one after another.
// Each store runs inside its own try/catch, so one broken website never stops the others.

import type { RawProduct, ScrapeContext, StoreScraper } from '../stores/types.ts';

export interface StoreResult {
  store: string;
  ok: boolean;
  count: number;
  skipped: number;
  error?: string;
}

/**
 * Remove unusable and duplicate records from one store's results.
 * - no id, no name or no valid price: skipped (with a warning)
 * - same store id twice (found under two categories): kept once, all categories kept in `queries`
 */
export function cleanRecords(products: RawProduct[]): { products: RawProduct[]; skipped: string[] } {
  const byId = new Map<string, RawProduct>();
  const skipped: string[] = [];
  for (const p of products) {
    const problems = [
      !p.id && 'no id',
      !p.name?.trim() && 'no name',
      !(Number.isFinite(p.price) && p.price > 0) && 'no valid price',
    ].filter(Boolean);
    if (problems.length) {
      skipped.push(`${p.store}:${p.id || '?'} "${p.name ?? ''}" (${problems.join(', ')})`);
      continue;
    }
    const seen = byId.get(p.id);
    if (seen) {
      if (!seen.queries!.includes(p.query)) seen.queries!.push(p.query);
    } else {
      byId.set(p.id, { ...p, queries: p.queries ?? [p.query] });
    }
  }
  return { products: [...byId.values()], skipped };
}

export async function runScrapers(
  scrapers: StoreScraper[],
  ctx: ScrapeContext,
  save: (store: string, products: RawProduct[]) => Promise<void>,
): Promise<StoreResult[]> {
  const results: StoreResult[] = [];
  for (const scraper of scrapers) {
    console.log(`Scraping ${scraper.id}...`);
    try {
      const { products, skipped } = cleanRecords(await scraper.scrape(ctx));
      for (const s of skipped) console.warn(`  ! skipped ${s}`);
      // An empty result usually means the site changed or blocked us:
      // keep the previous file instead of overwriting it with nothing.
      if (!products.length) throw new Error('no products found');
      await save(scraper.id, products);
      results.push({ store: scraper.id, ok: true, count: products.length, skipped: skipped.length });
    } catch (e) {
      const error = (e as Error).message;
      console.error(`  ✗ ${scraper.id} failed: ${error} (previous data kept, continuing)`);
      results.push({ store: scraper.id, ok: false, count: 0, skipped: 0, error });
    }
  }
  return results;
}
