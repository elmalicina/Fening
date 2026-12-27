import type { Browser } from 'playwright';
import type { HttpSettings } from '../config.ts';

export interface RawProduct {
  store: string;
  id: string;
  name: string;
  price: number;
  regularPrice?: number;
  onSale?: boolean;
  saleValidTo?: string;
  inStock?: boolean;
  url?: string;
  imageUrl?: string;
  imageUrls?: string[];
  sku?: string;
  barcode?: string | null;
  storeCategory?: string;
  unitOfMeasurement?: string;
  query: string;
  queries?: string[];
  scrapedAt: string;
  image?: string;
  raw?: unknown;
}

export interface ScrapeOptions {
  categories?: string[];
  limit?: number;
  maxPages: number;
  http: HttpSettings;
  now: string;
}

export interface ScrapeContext {
  options: ScrapeOptions;
  browser?: Browser;
}

export interface StoreScraper {
  id: string;
  name: string;
  url: string;
  needsBrowser: boolean;
  scrape(ctx: ScrapeContext): Promise<RawProduct[]>;
}
