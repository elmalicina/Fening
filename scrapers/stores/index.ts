import { amko } from './amko.ts';
import { bingo } from './bingo.ts';
import { tropic } from './tropic.ts';
import type { StoreScraper } from './types.ts';

export const STORE_SCRAPERS: StoreScraper[] = [tropic, amko, bingo];

export const STORES: Record<string, { name: string; url: string }> = Object.fromEntries(
  STORE_SCRAPERS.map((s) => [s.id, { name: s.name, url: s.url }]),
);
