// Store registry. To add a supermarket: create stores/<id>.ts that exports a
// StoreScraper, then add it to this list (see scrapers/README.md).

import { amko } from './amko.ts';
import { bingo } from './bingo.ts';
import { tropic } from './tropic.ts';
import type { StoreScraper } from './types.ts';

export const STORE_SCRAPERS: StoreScraper[] = [tropic, amko, bingo];

/** Store id -> display name and website, written into the catalog. */
export const STORES: Record<string, { name: string; url: string }> = Object.fromEntries(
  STORE_SCRAPERS.map((s) => [s.id, { name: s.name, url: s.url }]),
);
