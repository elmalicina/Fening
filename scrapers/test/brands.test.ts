import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { describe, it } from 'node:test';
import { brandsFromRows } from '../lib/brandRows.ts';
import { BRANDS } from '../lib/brands.ts';
import { detectBrand } from '../lib/normalize.ts';

describe('brands read from the brands table', () => {
  it('writes each spelling the way product names are compared, once', () => {
    const brands = brandsFromRows([{ name: 'Tešanjski kiseljak', aliases: ['Tešanjski  Kiseljak', 'tesanjski kiseljak'] }]);
    assert.deepEqual(brands, [{ name: 'Tešanjski kiseljak', aliases: ['tesanjski kiseljak'] }]);
  });

  it('drops empty spellings, and a brand that is left with none', () => {
    const brands = brandsFromRows([
      { name: 'Meggle', aliases: ['meggle', '  ', '...'] },
      { name: 'Nothing', aliases: ['', '!'] },
    ]);
    assert.deepEqual(brands, [{ name: 'Meggle', aliases: ['meggle'] }]);
  });

  it('keeps the order of the rows, so the same brand wins a tie as before', () => {
    const brands = brandsFromRows([
      { name: 'First', aliases: ['same'] },
      { name: 'Second', aliases: ['same'] },
    ]);
    assert.equal(detectBrand('Product same 1 kg', brands)?.name, 'First');
  });
});

describe('the brands table is filled from brands.ts', () => {
  it('the migration seed holds the same brands and spellings, in the same order', async () => {
    const dir = new URL('../../supabase/migrations/', import.meta.url);
    const file = (await fs.readdir(dir)).find((name) => name.endsWith('_add_brands_table.sql'));
    assert.ok(file, 'migration *_add_brands_table.sql not found');
    const sql = await fs.readFile(new URL(file, dir), 'utf8');

    // rows look like:  ('Meggle', array['meggle']),
    const text = (value: string) => value.replace(/''/g, "'");
    const rows = [...sql.matchAll(/^\s*\('((?:[^']|'')+)', array\[((?:'(?:[^']|'')+'(?:, )?)+)\]\)[,;]\s*$/gm)].map((m) => ({
      name: text(m[1]),
      aliases: [...m[2].matchAll(/'((?:[^']|'')+)'/g)].map((a) => text(a[1])),
    }));
    assert.deepEqual(rows, BRANDS);
  });
});
