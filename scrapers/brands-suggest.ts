// Suggest brands for the products that have none (ticket: bulk brand import, step 1).
// Only READS Supabase; it writes one file, which a person then checks and gives to
// `npm run brands:import`.
//
// Usage (from the repo root):
//   npm run brands:suggest                  write scrapers/data/brand-suggestions.csv
//   npm run brands:suggest -- --min=5       only brands found in at least 5 product names (default 3)
//   npm run brands:suggest -- --out=x.csv   another file name, inside scrapers/data
//   npm run brands:suggest -- --sep=";"      cells separated by ";" (Excel with Bosnian settings), default ","
//
// Open the file in Excel, delete the rows that are not brands (for example "mix"),
// fix names if needed, save as "CSV UTF-8". scrapers/data is not in Git.
// Needs scrapers/.env.local (see scrapers/.env.example).

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { DATA_DIR } from './config.ts';
import { brandsFromRows, type BrandRow } from './lib/brandRows.ts';
import { suggestBrands, suggestionsToCsv } from './lib/brandSuggest.ts';
import { readAll, secretClient } from './lib/db.ts';

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(2);
}

const { values: flags } = parseArgs({
  options: {
    min: { type: 'string', default: '3' },
    out: { type: 'string', default: 'brand-suggestions.csv' },
    sep: { type: 'string', default: ',' },
  },
});
const min = Number(flags.min);
if (!Number.isInteger(min) || min < 1) fail('--min must be a whole number, 1 or more.');
if (flags.sep !== ',' && flags.sep !== ';') fail('--sep must be , or ; (the one your Excel uses).');
const file = path.resolve(DATA_DIR, flags.out!);
if (path.relative(DATA_DIR, file).startsWith('..')) fail('--out must stay inside scrapers/data.');

const db = (() => {
  try {
    return secretClient();
  } catch (e) {
    return fail((e as Error).message);
  }
})();

console.log('Reading brands and products without a brand ...');
const rows = await readAll<BrandRow>('brands', (from, to) => db.from('brands').select('name, aliases').order('id').range(from, to));
const names = (
  await readAll<{ name: string }>('products', (from, to) =>
    db.from('products').select('name').is('brand', null).eq('brand_source', 'auto').order('id').range(from, to),
  )
).map((p) => p.name);
console.log(`  ${rows.length} brands, ${names.length} products without a brand`);

const suggestions = suggestBrands(names, brandsFromRows(rows), { min });
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, suggestionsToCsv(suggestions, flags.sep), 'utf8');

const covered = suggestions.reduce((sum, s) => sum + s.products, 0);
console.log(`${suggestions.length} suggested brands, together found in about ${covered} product names.`);
console.log(`Written: ${file}`);
console.log('Next: open it in Excel, delete the rows that are not brands, save as "CSV UTF-8", then:');
console.log('  npm run brands:import -- scrapers/data/brand-suggestions.csv --dry-run');
