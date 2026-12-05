// Build the catalog from the raw store files (no network needed).
//
// Usage (from the repo root):
//   npm run scrape:build                     reads scrapers/data/raw/*.json
//   npm run scrape:build -- --out=test-run   reads scrapers/data/test-run/raw/*.json
//
// Writes <data>/catalog.json and <data>/review-queue.json.

import path from 'node:path';
import { parseArgs } from 'node:util';
import { MAPPINGS_FILE, resolveOutDir } from './config.ts';
import { buildFromDisk } from './lib/catalog.ts';
import { STORES } from './stores/index.ts';

const { values: flags } = parseArgs({ options: { out: { type: 'string' } } });

try {
  const dataDir = resolveOutDir(flags.out);
  const { catalog, reviewQueue, warnings, missingStores } = await buildFromDisk({ dataDir, mappingsFile: MAPPINGS_FILE, stores: STORES });

  for (const s of missingStores) console.warn(`! no raw file for ${s} – skipped (run: npm run scrape -- ${s})`);
  if (warnings.length) {
    console.warn(`! ${warnings.length} warning(s):`);
    for (const w of warnings.slice(0, 15)) console.warn(`    ${w}`);
    if (warnings.length > 15) console.warn(`    ... and ${warnings.length - 15} more`);
  }

  const { listings, products, categories } = catalog;
  const storeIds = catalog.stores.map((s) => s.id);
  const categorised = listings.filter((l) => l.category !== 'ostalo').length;
  console.log(`${listings.length} listings, ${categorised} categorised, ${products.length} distinct products`);
  for (const c of categories) {
    const per = storeIds.map((s) => `${s} ${listings.filter((l) => l.category === c.id && l.store === s).length}`).join(', ');
    console.log(`  ${c.name.padEnd(17)} ${String(c.count).padStart(4)}  (${per})`);
  }
  const methodCounts: Record<string, number> = {};
  for (const l of listings) methodCounts[l.matchMethod] = (methodCounts[l.matchMethod] ?? 0) + 1;
  console.log(`Matching: ${Object.entries(methodCounts).map(([m, n]) => `${m} ${n}`).join(', ')}`);
  const multiStore = products.filter((p) => new Set(p.listingIds.map((id) => id.split(':')[0])).size > 1).length;
  console.log(`Products sold by 2+ stores: ${multiStore}. Pairs waiting for review: ${reviewQueue.length}`);
  const noSize = listings.filter((l) => l.category !== 'ostalo' && !l.size);
  if (noSize.length) console.log(`No package size found for ${noSize.length}: ${noSize.slice(0, 8).map((l) => l.originalName).join(' ; ')}`);
  console.log(`-> ${path.relative(process.cwd(), path.join(dataDir, 'catalog.json'))}, review-queue.json`);
} catch (e) {
  console.error(`Error: ${(e as Error).message}`);
  process.exitCode = 1;
}
