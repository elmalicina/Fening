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
