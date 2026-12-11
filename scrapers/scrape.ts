// Scrape the staple basket from each store into <data>/raw/<store>.json.
//
// Usage (from the repo root):
//   npm run scrape                                   all stores, all categories
//   npm run scrape -- tropic amko                    only these stores
//   npm run scrape -- --categories=mlijeko,jaja      only these basket categories
//   npm run scrape -- --limit=5 --max-pages=1        fewer products / pages (default: all)
//   npm run scrape -- --delay=4000                   slower (ms between requests)
//   npm run scrape -- --images                       also download product images
//   npm run scrape -- --out=test-run                 write to scrapers/data/test-run

import path from 'node:path';
import { parseArgs } from 'node:util';
import { CATEGORIES } from './basket.ts';
import { HTTP, resolveOutDir } from './config.ts';
import { downloadImages } from './lib/images.ts';
import { writeJson } from './lib/io.ts';
import { runScrapers } from './lib/runner.ts';
import { STORE_SCRAPERS } from './stores/index.ts';
import type { ScrapeContext } from './stores/types.ts';

const { values: flags, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    categories: { type: 'string' },
    limit: { type: 'string' },
    'max-pages': { type: 'string' },
    delay: { type: 'string' },
    images: { type: 'boolean', default: false },
    out: { type: 'string' },
  },
});

function positiveInt(name: string, value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1) throw new Error(`--${name} must be a whole number above 0, got "${value}"`);
  return n;
}

function fail(message: string): never {
  console.error(`Error: ${message}`);
  process.exit(2);
}

let ctx: ScrapeContext;
let outDir: string;
try {
  outDir = resolveOutDir(flags.out);
  const categories = flags.categories?.split(',').map((c) => c.trim()).filter(Boolean);
  const unknownCat = categories?.filter((c) => !CATEGORIES.some((k) => k.id === c));
  if (unknownCat?.length) throw new Error(`unknown category: ${unknownCat.join(', ')}. Known: ${CATEGORIES.map((c) => c.id).join(', ')}`);
  ctx = {
    options: {
      categories,
      // No --limit: take every product in each category.
      limit: flags.limit === undefined ? undefined : positiveInt('limit', flags.limit, 1),
      maxPages: positiveInt('max-pages', flags['max-pages'], 30),
      http: { ...HTTP, delayMs: positiveInt('delay', flags.delay, HTTP.delayMs) },
      now: new Date().toISOString(),
    },
  };
} catch (e) {
  fail((e as Error).message);
}

const unknownStores = positionals.filter((id) => !STORE_SCRAPERS.some((s) => s.id === id));
if (unknownStores.length) fail(`unknown store: ${unknownStores.join(', ')}. Known: ${STORE_SCRAPERS.map((s) => s.id).join(', ')}`);
const chosen = positionals.length ? STORE_SCRAPERS.filter((s) => positionals.includes(s.id)) : STORE_SCRAPERS;

console.log(`Output folder: ${outDir}`);
// Playwright is loaded only when a chosen store needs a browser.
const needsBrowser = chosen.some((s) => s.needsBrowser);
const browser = needsBrowser ? await (await import('playwright')).chromium.launch() : undefined;
let results;
try {
  ctx.browser = browser;
  results = await runScrapers(chosen, ctx, async (store, products) => {
    if (flags.images) await downloadImages(outDir, store, products, ctx.options.http);
    const file = path.join(outDir, 'raw', `${store}.json`);
    await writeJson(file, products);
    console.log(`  -> ${path.relative(process.cwd(), file)} (${products.length} products)`);
  });
} finally {
  await browser?.close();
}

console.log('\nSummary:');
for (const r of results) console.log(`  ${r.ok ? '✓' : '✗'} ${r.store.padEnd(8)} ${r.ok ? `${r.count} products${r.skipped ? `, ${r.skipped} skipped` : ''}` : r.error}`);
if (results.some((r) => !r.ok)) process.exitCode = 1;
