import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from '../config.ts';
import { buildCatalog, buildFromDisk, classify, readMappings, type BuildOutput } from '../lib/catalog.ts';
import type { RawProduct } from '../stores/types.ts';
import { STORES } from '../stores/index.ts';

const FIXTURES = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');
const NOW = '2026-12-05T12:00:00.000Z';

async function loadFixtures(): Promise<Record<string, RawProduct[]>> {
  const raw: Record<string, RawProduct[]> = {};
  for (const s of Object.keys(STORES)) raw[s] = JSON.parse(await fs.readFile(path.join(FIXTURES, 'raw', `${s}.json`), 'utf8'));
  return raw;
}

describe('flavoured milk', () => {
  const milk = (name: string) => classify(name, 'bingo', '');

  it('is milk, with its flavour kept apart from plain milk', () => {
    const okus = (name: string) => milk(name)?.attrs['okus'](name);
    assert.equal(milk('Čokoladno mlijeko Dukat 1l')?.id, 'mlijeko');
    assert.equal(okus('Čokoladno mlijeko Dukat 1l'), 'čokoladno');
    assert.equal(okus('Mlijeko cokoladno 1 l Z bregov'), 'čokoladno');
    assert.equal(okus('MLIJEKO SA UKUSOM JAGODE 0.2L'), 'jagoda');
    assert.equal(okus('Mlijeko 2,8% Meggle 1l'), 'obično');
  });

  it('does not turn chocolate or plant drinks into milk', () => {
    assert.equal(milk('Čokolada Milka Alpsko mlijeko 100g')?.id, 'cokolada'); // chocolate, not milk
    assert.equal(milk('KOKOSOVO MLIJEKO BEZ SECERA 1L'), undefined);
    assert.equal(milk('ZOBENO MLIJEKO BEZ SECERA 1L'), undefined);
  });
});

describe('water', () => {
  const water = (name: string) => {
    const category = classify(name, 'bingo', '');
    return category?.id === 'voda' ? `${category.attrs['vrsta'](name)}, ${category.attrs['okus'](name)}` : category?.id;
  };

  it('tells plain water from flavoured water and vitamin drinks', () => {
    assert.equal(water('Voda prirodna izvorska 0,5 l Jana'), 'negazirana, bez okusa');
    assert.equal(water('Voda prirodna mineralna 1,5l Sara'), 'negazirana, bez okusa');
    assert.equal(water('Voda prirodna gazirana 1,5 l Olimpija'), 'gazirana / mineralna, bez okusa');
    assert.equal(water('Voda gazirana kruska Remix 0,5 l Knjaz'), 'gazirana / mineralna, aromatizirana');
    assert.equal(water('Voda vitamin imuno 0,5 l Jana'), 'negazirana, aromatizirana');
  });

  it('treats a water that does not say as still, and a kiseljak as mineral', () => {
    assert.equal(water('Voda Leda 1,5l'), 'negazirana, bez okusa');
    assert.equal(water('Voda Tesanjski kiseljak 1,5 L PET Oaza'), 'gazirana / mineralna, bez okusa');
    assert.equal(water('Knjaz Milos 1,50 l PET voda'), 'gazirana / mineralna, bez okusa');
  });

  it('does not count juices as water', () => {
    assert.equal(water('Sok gazirani voda Exotic kruska 0,25 l'), undefined);
  });
});

describe('products that only mention a category', () => {
  const category = (name: string, query = '') => classify(name, 'tropic', query)?.id;

  it('keeps other products out of rice, sugar, coffee and pasta', () => {
    assert.equal(category('HRANA ZA PSE RIBA I RIŽA 3kg', 'riza'), undefined);
    assert.equal(category('Cokolada riza 200 g Kandit', 'riza'), 'cokolada'); // chocolate, not rice
    assert.equal(category('DOZER ZA ŠEĆER', 'secer'), undefined);
    assert.equal(category('Kafa mljevena 400g+ secer', 'secer'), 'kafa');
    assert.equal(category('Bjelilo za kafu 200g', 'kafa'), undefined);
    assert.equal(category('Kasica djecija tjestenina/mrkva 220 g Bebivita', 'tjestenina'), undefined);
  });

  it('still recognises the real ones', () => {
    assert.equal(category('Riza basmati 1kg,Pansari', 'riza'), 'riza');
    assert.equal(category('Imperijal kocka šećer lomljena 750g', 'secer'), 'secer');
    assert.equal(category('SMEĐI ŠEĆER DEMERARA 500g', 'secer'), 'secer');
  });

  it('groups cold coffee, fruit yogurt and powdered milk on their own', () => {
    const attr = (name: string, key: string) => classify(name, 'tropic', '')?.attrs[key]?.(name);
    assert.equal(attr('HLADNA KAFA LATTE 250ml NESCAFE', 'oblik'), 'hladna');
    assert.equal(attr('Instant kafa 18 g stapic Ice Coffe Jacobs', 'oblik'), 'instant');
    assert.equal(attr('Jogurt vocni bobica 330g Dukat', 'dodaci'), 'voćni');
    assert.equal(category('Bombone jagoda jogurt 100g'), 'bombone'); // candy, not yogurt
    assert.equal(attr('Mlijeko u prahu 250 g Topingo', 'oblik'), 'u prahu');
    assert.equal(attr('COK  MLIJEKO CRNA  COKOLADA 0.5L D', 'okus'), 'čokoladno');
  });
});

describe('catalog from fixtures', () => {
  let out: BuildOutput;
  before(async () => {
    out = buildCatalog({ raw: await loadFixtures(), stores: STORES, generatedAt: NOW });
  });
  const listing = (id: string) => out.catalog.listings.find((l) => l.id === id)!;
  const productOf = (id: string) => listing(id).productId;

  it('has the table-like shape planned for Supabase', () => {
    assert.deepEqual(Object.keys(out.catalog), ['schemaVersion', 'generatedAt', 'currency', 'stores', 'categories', 'products', 'listings', 'prices']);
    assert.equal(out.catalog.listings.length, out.catalog.prices.length);
    for (const p of out.catalog.products) for (const id of p.listingIds) assert.equal(productOf(id), p.id);
  });

  it('skips incomplete records and duplicates, with warnings', () => {
    const ids = out.catalog.listings.map((l) => l.id);
    assert.equal(new Set(ids).size, ids.length, 'no duplicate listings');
    assert.equal(ids.filter((id) => id === 'tropic:300004').length, 1);
    assert.ok(!ids.includes('tropic:300006'), 'record without a name is skipped');
    assert.ok(!ids.includes('bingo:97692'), 'record without a price is skipped');
    assert.ok(out.warnings.some((w) => w.includes('duplicate')));
    assert.ok(out.warnings.some((w) => w.includes('incomplete')));
  });

  it('keeps original names and store ids, and never uses the SKU as barcode', () => {
    const l = listing('amko:102619');
    assert.equal(l.originalName, 'Brašno pšenično integralno 1kg Klas');
    assert.equal(l.storeProductId, '102619');
    assert.equal(l.storeSku, '102619');
    assert.equal(l.barcode, null);
  });

  it('matches the same product across stores by name', () => {
    assert.equal(productOf('tropic:171775'), productOf('amko:102619')); // flour, diacritics differ
    assert.equal(productOf('tropic:186097'), productOf('amko:112635')); // water, word order differs
    assert.equal(productOf('tropic:300001'), productOf('amko:112755')); // Meggle milk 2.8% 1 l
  });

  it('keeps different fat % and sizes apart', () => {
    assert.notEqual(productOf('tropic:300002'), productOf('amko:112755')); // 3.2% vs 2.8%
    assert.notEqual(productOf('amko:112755'), productOf('amko:112756')); // 1 l vs 0.5 l
  });

  it('matches by barcode and ignores an invalid barcode', () => {
    assert.equal(productOf('tropic:300004'), 'gtin:03870000000013');
    assert.equal(productOf('amko:112758'), 'gtin:03870000000013');
    assert.equal(listing('amko:112759').barcode, null);
    assert.ok(out.warnings.some((w) => w.includes('amko:112759') && w.includes('wrong check digit')));
  });

  it('puts uncertain pairs in the review queue', () => {
    assert.ok(out.reviewQueue.some((r) => r.a === 'amko:112757' && r.b === 'tropic:300003'));
    assert.notEqual(productOf('amko:112757'), productOf('tropic:300003'));
  });

  it('handles missing size and weighed goods', () => {
    assert.equal(listing('tropic:300005').size, null);
    const salad = out.catalog.prices.find((p) => p.listingId === 'bingo:97691')!;
    assert.deepEqual([salad.unitPrice, salad.unitPriceLabel], [7.95, 'KM/kg']);
  });

  it('calculates the price per kg / l', () => {
    const milk = out.catalog.prices.find((p) => p.listingId === 'amko:112756')!; // 1.45 KM for 0.5 l
    assert.deepEqual([milk.unitPrice, milk.unitPriceLabel], [2.9, 'KM/l']);
  });
});

describe('files on disk', () => {
  let dir: string;
  before(async () => {
    dir = await fs.mkdtemp(path.join(os.tmpdir(), 'fening-scraper-'));
    await fs.cp(path.join(FIXTURES, 'raw'), path.join(dir, 'raw'), { recursive: true });
  });
  after(async () => fs.rm(dir, { recursive: true, force: true }));

  it('writes valid JSON, and repeated runs give identical output', async () => {
    const opts = { dataDir: dir, mappingsFile: path.join(dir, 'no-mappings.json'), stores: STORES, generatedAt: NOW };
    await buildFromDisk(opts);
    const first = await fs.readFile(path.join(dir, 'catalog.json'), 'utf8');
    const firstReview = await fs.readFile(path.join(dir, 'review-queue.json'), 'utf8');
    await buildFromDisk(opts);
    assert.equal(await fs.readFile(path.join(dir, 'catalog.json'), 'utf8'), first);
    assert.equal(await fs.readFile(path.join(dir, 'review-queue.json'), 'utf8'), firstReview);
    assert.equal(JSON.parse(first).schemaVersion, 1);
    await assert.rejects(fs.access(path.join(dir, 'catalog.json.tmp')), 'no temp file left behind');
  });

  it('reports a missing store file instead of failing', async () => {
    await fs.rm(path.join(dir, 'raw', 'bingo.json'));
    const { missingStores } = await buildFromDisk({ dataDir: dir, mappingsFile: path.join(dir, 'none.json'), stores: STORES, generatedAt: NOW });
    assert.deepEqual(missingStores, ['bingo']);
  });

  it('rejects a malformed mappings file with a clear message', async () => {
    const file = path.join(dir, 'bad-mappings.json');
    await fs.writeFile(file, JSON.stringify({ sameAs: [{ listing: 'tropic:1' }] }));
    await assert.rejects(readMappings(file), /needs "listing" and "sameAs"/);
  });
});

describe('smoke test with the real local data', () => {
  it('builds the full local catalog without errors (skipped if there is no local data)', async (t) => {
    const rawDir = path.join(DATA_DIR, 'raw');
    try {
      await fs.access(rawDir);
    } catch {
      t.skip('no scrapers/data/raw yet');
      return;
    }
    const raw: Record<string, RawProduct[]> = {};
    for (const s of Object.keys(STORES)) {
      try {
        raw[s] = JSON.parse(await fs.readFile(path.join(rawDir, `${s}.json`), 'utf8'));
      } catch {
        // store not scraped locally
      }
    }
    const a = buildCatalog({ raw, stores: STORES, generatedAt: NOW });
    const b = buildCatalog({ raw, stores: STORES, generatedAt: NOW });
    assert.deepEqual(a, b, 'two builds of the same data are identical');
    const ids = a.catalog.listings.map((l) => l.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const l of a.catalog.listings) assert.equal(l.barcode, null, 'no store provides barcodes today');
  });
});
