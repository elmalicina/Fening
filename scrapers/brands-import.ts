// Add brands and spellings to the `brands` table from a checked file (bulk brand import, step 2).
// The file is the one `npm run brands:suggest` writes, after a person has deleted the
// rows that are not brands. Columns used: `brand` and `spelling`.
//
// Usage (from the repo root):
//   npm run brands:import -- scrapers/data/brand-suggestions.csv --dry-run   only say what would be added
//   npm run brands:import -- scrapers/data/brand-suggestions.csv             add them
//
// It only ADDS: a new brand, or a spelling for a brand that exists. It never deletes or
// renames. Same rules as the Admin "Brands" tab (no empty spelling, at most 60 characters,
// a spelling belongs to one brand). Tell the team before the real run: the table is shared.
// Afterwards run `npm run match` (first with --dry-run) so the products get the brands.
// Needs scrapers/.env.local and the migration *_scraper_can_write_brands.sql.

import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { readAll, secretClient } from './lib/db.ts';
import { chunk } from './lib/ingest.ts';
import { parseBrandCsv, planBrandImport, type SkipReason, type StoredBrandRow } from './lib/brandImport.ts';

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(2);
}

const { values: flags, positionals } = parseArgs({ allowPositionals: true, options: { 'dry-run': { type: 'boolean', default: false } } });
const dryRun = flags['dry-run'];
if (positionals.length !== 1)
  fail('give the file to import, for example: npm run brands:import -- scrapers/data/brand-suggestions.csv --dry-run');
const file = path.resolve(positionals[0]);
if (!fs.existsSync(file)) fail(`file not found: ${file}`);

const { rows, problems, repaired } = parseBrandCsv(fs.readFileSync(file, 'utf8'));
if (problems.length > 0) fail(`the file has problems:\n  ${problems.join('\n  ')}`);
if (rows.length === 0) fail('the file has no brands.');

const db = (() => {
  try {
    return secretClient();
  } catch (e) {
    return fail((e as Error).message);
  }
})();

const stored = await readAll<StoredBrandRow>('brands', (from, to) =>
  db.from('brands').select('id, name, aliases').order('id').range(from, to),
).catch((e: Error) => fail(e.message));
const plan = planBrandImport(rows, stored);

const WHY: Record<SkipReason, string> = {
  'already-there': 'the brand has this spelling already',
  'other-brand': 'another brand has this spelling',
  empty: 'nothing left of the spelling',
  'too-long': 'the spelling is over 60 characters',
  'name-too-long': 'the brand name is over 60 characters',
};

if (repaired) console.log('Note: Excel had broken the letters (for example č, š, ž) in this file; they were repaired.');
console.log(`${rows.length} rows read, ${stored.length} brands in the table.`);
for (const b of plan.newBrands) console.log(`  new brand  ${b.name}  (${b.aliases.join(', ')})`);
for (const b of plan.extraSpellings) console.log(`  spelling   ${b.name}  +${b.added.join(', ')}`);
for (const s of plan.skipped) {
  console.log(`  skipped    line ${s.line}: ${s.brand} / ${s.spelling}: ${WHY[s.reason]}${s.other ? ` (${s.other})` : ''}`);
}
console.log(
  `Would add ${plan.newBrands.length} brands and spellings to ${plan.extraSpellings.length} existing brands; ${plan.skipped.length} rows skipped.`,
);

if (dryRun) {
  console.log('Dry run: nothing was written.');
} else {
  for (const part of chunk(plan.newBrands, 200)) {
    const { error } = await db.from('brands').insert(part);
    if (error) fail(`adding brands: ${error.message}. Has the migration *_scraper_can_write_brands.sql been applied?`);
  }
  for (const b of plan.extraSpellings) {
    const { error } = await db.from('brands').update({ aliases: b.aliases }).eq('id', b.id);
    if (error) fail(`adding spellings to ${b.name}: ${error.message}`);
  }
  console.log('Done. Next: npm run match -- --dry-run, then npm run match.');
}
