// Tropic (eshop.tropic.ba): public WooCommerce Store API.
// Each basket category is read page by page (100 products per page) until the
// last page, so we get every product in the category, not only the first few.

import { asList, categoriesForStore } from '../basket.ts';
import { MAX_PAGES_PER_CATEGORY, USER_AGENT } from '../config.ts';
import { HttpError, sleep, withRetry } from '../lib/http.ts';
import { collectPages } from '../lib/paging.ts';
import type { RawProduct, StoreScraper } from './types.ts';

/**
 * Products per request. The API allows up to 100, but Tropic's server sometimes
 * needs more than 20 s for 100 (our timeout), so we ask for 50 at a time.
 */
const PER_PAGE_MAX = 50;

// Only the fields we use from the WooCommerce Store API response.
interface WooProduct {
  id: number;
  name: string;
  permalink: string;
  sku: string;
  on_sale: boolean;
  is_in_stock: boolean;
  prices: { price: string; regular_price: string; currency_minor_unit: number };
  images: { src: string }[];
  categories: { name: string }[];
}

export const tropic: StoreScraper = {
  id: 'tropic',
  name: 'Tropic',
  url: 'https://eshop.tropic.ba',
  needsBrowser: false,

  async scrape({ options }) {
    const out: RawProduct[] = [];
    const categories = categoriesForStore('tropic', options.categories);
    let failed = 0;
    for (const cat of categories) {
      const src = cat.sources.tropic!;
      // With --limit=5 there is no need to download 100 per page.
      const perPage = Math.min(PER_PAGE_MAX, options.limit ?? PER_PAGE_MAX);
      try {
        const items = await collectPages<WooProduct>(async (pageIndex) => {
          // Sorted by title (A–Z), so the order does not change while we page through.
          const q = new URLSearchParams({
            per_page: String(perPage), page: String(pageIndex + 1), orderby: 'title', order: 'asc',
          });
          if (src.category) q.set('category', asList(src.category).join(','));
          if (src.search) q.set('search', src.search);
          const label = `tropic ${cat.id} page ${pageIndex + 1}`;
          return withRetry(label, async () => {
            const res = await fetch(`${this.url}/wp-json/wc/store/products?${q}`, {
              headers: { 'User-Agent': USER_AGENT },
              signal: AbortSignal.timeout(options.http.timeoutMs),
            });
            if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status}`);
            // WooCommerce tells us how many pages there are in the X-WP-TotalPages header.
            const totalPages = Number(res.headers.get('x-wp-totalpages') ?? 0);
            return { items: (await res.json()) as WooProduct[], isLast: pageIndex + 1 >= totalPages };
          }, options.http);
        }, { limit: options.limit, maxPages: MAX_PAGES_PER_CATEGORY, delayMs: options.http.delayMs });
        console.log(`  tropic ${cat.id}: ${items.length}`);
        for (const p of items) {
          const div = 10 ** p.prices.currency_minor_unit;
          out.push({
            store: 'tropic',
            id: String(p.id),
            name: decodeEntities(p.name),
            price: Number(p.prices.price) / div,
            regularPrice: Number(p.prices.regular_price) / div,
            onSale: p.on_sale,
            inStock: p.is_in_stock,
            url: p.permalink,
            imageUrl: p.images[0]?.src,
            imageUrls: p.images.map((i) => i.src),
            sku: p.sku || undefined, // Tropic's own article code, not a barcode
            barcode: null,
            storeCategory: p.categories.map((c) => c.name).filter((n) => !/privremena/i.test(n)).join(' / '),
            query: cat.id,
            scrapedAt: options.now,
            raw: p,
          });
        }
      } catch (e) {
        failed++;
        console.error(`  ! ${(e as Error).message} – category skipped`);
      }
      await sleep(options.http.delayMs);
    }
    if (categories.length && failed === categories.length) throw new Error('every category failed');
    return out;
  },
};

function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'");
}
