// Amko (amkoshop.ba): Angular shop with a JSON API behind an anonymous token.
// We open one normal shop page in Chromium, let the site obtain its own public
// token, and reuse the exact request the page makes. No login, no protection bypass.
// Each basket category is read page by page until the API says `last: true`.

import { asList, categoriesForStore } from '../basket.ts';
import { MAX_PAGES_PER_CATEGORY, USER_AGENT } from '../config.ts';
import { HttpError, sleep, withRetry } from '../lib/http.ts';
import { collectPages } from '../lib/paging.ts';
import type { RawProduct, StoreScraper } from './types.ts';

/** Products per Amko request (the shop page itself asks for 36). */
const PAGE_SIZE = 50;

// Only the fields we use from the Amko API response.
interface AmkoOffer {
  regularPrice: number;
  quantityOnStock: number;
  saleDetails?: { amountFrom: number; salePrice: number; validTo?: string }[];
  product: {
    id: string;
    code: string;
    name: string;
    images?: { path: string; isMain?: boolean }[];
    productMerchandiseGroup?: { name: string };
    unitOfMeasurement?: { code: string };
  };
}

const IMAGE_BASE = 'https://eurobit-wsh.s3.eu-west-1.amazonaws.com/prod';

export const amko: StoreScraper = {
  id: 'amko',
  name: 'Amko',
  url: 'https://amkoshop.ba',
  needsBrowser: true,

  async scrape({ browser, options }) {
    if (!browser) throw new Error('amko needs a browser');
    const page = await browser.newPage({ userAgent: USER_AGENT });
    try {
      const apiReq = page.waitForRequest((r) => r.url().includes('/wsh/api/v1/offered-products/shop'), { timeout: 60_000 });
      await page.goto(`${this.url}/shop/kategorija/mlijeko?co=04.01.01.`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
      const req = await apiReq;
      const template = JSON.parse(req.postData() ?? '{}') as Record<string, unknown>;
      const headers = { authorization: req.headers().authorization, 'content-type': 'application/json', accept: 'application/json' };

      const out: RawProduct[] = [];
      const categories = categoriesForStore('amko', options.categories);
      let failed = 0;
      for (const cat of categories) {
        try {
          // A category can have several merchandise groups (sweets: one per kind of chocolate, biscuit...).
          const items: AmkoOffer[] = [];
          for (const group of asList(cat.sources.amko!.group)) {
            items.push(...(await collectPages<AmkoOffer>(async (pageIndex) => {
              // Amko counts pages from 0, like our helper. `page` picks the page.
              const body = {
                ...template, page: pageIndex, pageSize: PAGE_SIZE,
                searchMap: { productMerchandiseGroupCode: group },
              };
              return withRetry(`amko ${cat.id} ${group} page ${pageIndex + 1}`, async () => {
                const res = await page.request.post(req.url(), { data: body, headers, timeout: options.http.timeoutMs });
                if (!res.ok()) throw new HttpError(res.status(), `HTTP ${res.status()}`);
                // The answer says itself whether this was the last page (`last: true`).
                const json = (await res.json()) as { content: AmkoOffer[]; last?: boolean };
                return { items: json.content, isLast: json.last ?? true };
              }, options.http);
            }, { limit: options.limit, maxPages: MAX_PAGES_PER_CATEGORY, delayMs: options.http.delayMs })));
            await sleep(options.http.delayMs);
          }
          console.log(`  amko ${cat.id}: ${items.length}`);
          for (const o of items) out.push(toRaw(o, cat.id, options.now));
        } catch (e) {
          failed++;
          console.error(`  ! ${(e as Error).message} – category skipped`);
        }
        await sleep(options.http.delayMs);
      }
      if (categories.length && failed === categories.length) throw new Error('every category failed');
      return out;
    } finally {
      await page.close();
    }
  },
};

function toRaw(o: AmkoOffer, query: string, now: string): RawProduct {
  const p = o.product;
  const sale = o.saleDetails?.find((s) => s.amountFrom <= 1) ?? o.saleDetails?.[0];
  const price = sale?.salePrice ?? o.regularPrice;
  const img = p.images?.find((i) => i.isMain) ?? p.images?.[0];
  const name = p.name.trim();
  return {
    store: 'amko',
    id: p.code,
    name,
    price,
    regularPrice: o.regularPrice,
    onSale: price < o.regularPrice,
    saleValidTo: sale?.validTo,
    inStock: o.quantityOnStock > 0,
    url: `https://amkoshop.ba/shop/proizvod/${encodeURIComponent(name.replace(/\s+/g, '-'))}/${p.id}`,
    imageUrl: img && `${IMAGE_BASE}${img.path}`,
    imageUrls: (p.images ?? []).map((i) => `${IMAGE_BASE}${i.path}`),
    sku: p.code, // Amko's own article code, not a barcode
    barcode: null,
    storeCategory: p.productMerchandiseGroup?.name,
    unitOfMeasurement: p.unitOfMeasurement?.code,
    query,
    scrapedAt: now,
    raw: o,
  };
}
