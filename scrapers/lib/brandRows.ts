// Turns rows of the `brands` table into the Brand list the matcher uses.
// The table keeps what an Admin typed, so each spelling is written here the
// way product names are compared (lowercase, no diacritics, see normalize.ts).

import type { Brand } from './brands.ts';
import { normalizeText } from './normalize.ts';

export interface BrandRow {
  name: string;
  aliases: string[];
}

export function brandsFromRows(rows: BrandRow[]): Brand[] {
  const brands: Brand[] = [];
  for (const row of rows) {
    const aliases = [...new Set(row.aliases.map(normalizeText).filter(Boolean))];
    if (aliases.length > 0) brands.push({ name: row.name, aliases });
  }
  return brands;
}
