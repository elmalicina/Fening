// Bingo (bingotuzla.ba/trgovina): plain HTML pages read with Playwright.
// Bingo only publishes a few (mostly promo) items online and has no search,
// so we read the shop pages and classify the products by name later.

import { USER_AGENT } from '../config.ts';
import { HttpError, sleep, withRetry } from '../lib/http.ts';
import type { RawProduct, StoreScraper } from './types.ts';

export const bingo: StoreScraper = {
  id: 'bingo',
  name: 'Bingo',
  url: 'https://www.bingotuzla.ba',
  needsBrowser: true,

  async scrape({ browser, options }) {
    if (!browser) throw new Error('bingo needs a browser');
    const page = await browser.newPage({ userAgent: USER_AGENT });
    const out: RawProduct[] = [];
    try {
      for (let n = 1; n <= options.maxPages; n++) {
        const url = n === 1 ? `${this.url}/trgovina/` : `${this.url}/trgovina/page/${n}/`;
        const status = await withRetry(`bingo page ${n}`, async () => {
          const res = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: options.http.timeoutMs });
          const code = res?.status() ?? 0;
          if (code === 404) return 404; // past the last page: normal end
          if (!res || !res.ok()) throw new HttpError(code, `HTTP ${code}`);
          return code;
        }, options.http);
        if (status === 404) break;

        // This callback runs inside the web page, not in Node.
        const items = await page.$$eval('li.product', (els) => els.map((el) => {
          const num = (s?: string | null) => (s ? parseFloat(s.replace(/[^\d.,]/g, '').replace(',', '.')) : undefined);
          const img = el.querySelector('img');
          const srcset = (img?.getAttribute('srcset') || '').split(',').map((s) => s.trim().split(' '));
          const biggest = srcset.sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0]?.[0];
          const ins = el.querySelector('.price ins bdi')?.textContent;
          const del = el.querySelector('.price del bdi')?.textContent;
          const plain = el.querySelector('.price bdi')?.textContent;
          return {
            id: (el.className.match(/post-(\d+)/) || [])[1],
            name: el.querySelector('.woocommerce-loop-product__title')?.textContent?.trim(),
            price: num(ins ?? plain),
            regularPrice: num(del ?? plain),
            onSale: !!ins,
            inStock: el.classList.contains('instock'),
            url: el.querySelector('a')?.href,
            imageUrl: biggest || img?.src,
            storeCategory: [...el.classList].filter((c) => c.startsWith('product_cat-')).map((c) => c.slice(12)).join(' / '),
            rawHtml: el.outerHTML,
          };
        }));
        console.log(`  bingo page ${n}: ${items.length}`);
        if (!items.length) break;
        for (const { rawHtml, ...i } of items) {
          // Incomplete items (no id/name/price) are filtered out later with a warning.
          out.push({
            store: 'bingo',
            ...i,
            id: i.id ?? '',
            name: i.name ?? '',
            price: i.price ?? NaN,
            imageUrls: [i.imageUrl].filter((u): u is string => !!u),
            sku: undefined, // Bingo shows no article code; i.id is a web-page id
            barcode: null,
            query: 'trgovina',
            scrapedAt: options.now,
            raw: { html: rawHtml },
          });
        }
        await sleep(options.http.delayMs);
      }
    } finally {
      await page.close();
    }
    return out;
  },
};
