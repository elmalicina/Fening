// Tropic (eshop.tropic.ba): public WooCommerce Store API, one request per basket category.

import { categoriesForStore } from '../basket.ts';
import { USER_AGENT } from '../config.ts';
import { fetchJson, sleep } from '../lib/http.ts';
import type { RawProduct, StoreScraper } from './types.ts';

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
      const q = new URLSearchParams({ per_page: String(options.limit), orderby: 'popularity' });
      if (src.category) q.set('category', String(src.category));
      if (src.search) q.set('search', src.search);
      try {
        const items = await fetchJson<WooProduct[]>(
          `${this.url}/wp-json/wc/store/products?${q}`, `tropic ${cat.id}`, options.http, { 'User-Agent': USER_AGENT });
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
