// Shapes shared by every store scraper.

import type { Browser } from 'playwright';
import type { HttpSettings } from '../config.ts';

/** One product exactly as a store returned it (saved to data/raw/<store>.json). */
export interface RawProduct {
  store: string;
  /** The store's own product id (unique within that store). */
  id: string;
  /** Original product name, never changed. */
  name: string;
  price: number;
  regularPrice?: number;
  onSale?: boolean;
  saleValidTo?: string;
  inStock?: boolean;
  url?: string;
  imageUrl?: string;
  imageUrls?: string[];
  /** Store-internal article code. NOT a barcode. */
  sku?: string;
  /** EAN/GTIN barcode as a string, only when the store really provides one. No store does today. */
  barcode?: string | null;
  storeCategory?: string;
  unitOfMeasurement?: string;
  /** Basket category id the product was found under (the first one). */
  query: string;
  /** All basket categories the product was found under. */
  queries?: string[];
  scrapedAt: string;
  /** Path of the downloaded image, relative to the data folder (only with --images). */
  image?: string;
  /** Untouched store response, kept for debugging. */
  raw?: unknown;
}

export interface ScrapeOptions {
  /** Only these basket categories (undefined = all). */
  categories?: string[];
  /** Max products per category per store. undefined = every product in the category. */
  limit?: number;
  /** Max listing pages (stores that page through a shop, like Bingo). */
  maxPages: number;
  http: HttpSettings;
  /** Timestamp written into every product of this run. */
  now: string;
}

export interface ScrapeContext {
  options: ScrapeOptions;
  /** Only set for stores with needsBrowser = true. */
  browser?: Browser;
}

/** What every store module exports. To add a store, implement this and register it in stores/index.ts. */
export interface StoreScraper {
  id: string;
  name: string;
  url: string;
  /** true if it needs a Playwright Chromium browser. */
  needsBrowser: boolean;
  scrape(ctx: ScrapeContext): Promise<RawProduct[]>;
}
