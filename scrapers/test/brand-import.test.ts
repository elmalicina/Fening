import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parseBrandCsv, planBrandImport, type StoredBrandRow } from '../lib/brandImport.ts';

describe('reading the brand file', () => {
  it('repairs letters that Excel broke (UTF-8 read as Windows-1252)', () => {
    const { rows, repaired } = parseBrandCsv('brand,spelling\nKraÅ¡,kras\nÄŒokolada Å\u00A0tark,stark\nPadjeni,padjeni\n');
    assert.equal(repaired, true);
    assert.deepEqual(
      rows.map((r) => r.brand),
      ['Kraš', 'Čokolada Štark', 'Padjeni'],
    );
  });

  it('leaves good text alone', () => {
    const { rows, repaired } = parseBrandCsv('brand,spelling\nKraš,kras\nČedevita,cedevita\n');
    assert.equal(repaired, false);
    assert.deepEqual(
      rows.map((r) => r.brand),
      ['Kraš', 'Čedevita'],
    );
  });

  it('reads the file Excel saves: semicolons, UTF-8 mark, Windows line ends', () => {
    const { rows, problems } = parseBrandCsv('\uFEFFbrand;spelling;products\r\nPringles;pringles;31\r\nMilka;milka;84\r\n');
    assert.deepEqual(problems, []);
    assert.deepEqual(rows, [
      { line: 2, brand: 'Pringles', spelling: 'pringles' },
      { line: 3, brand: 'Milka', spelling: 'milka' },
    ]);
  });

  it('ignores the sep= line Excel needs, and counts lines from the top of the file', () => {
    const { rows } = parseBrandCsv('\uFEFFsep=;\r\nbrand;spelling\r\nPringles;pringles\r\n');
    assert.deepEqual(rows, [{ line: 3, brand: 'Pringles', spelling: 'pringles' }]);
  });

  it('reads commas too, and quoted cells', () => {
    const { rows } = parseBrandCsv('brand,spelling\n"Moja, Kravica","moja kravica"\n');
    assert.deepEqual(rows, [{ line: 2, brand: 'Moja, Kravica', spelling: 'moja kravica' }]);
  });

  it('skips empty lines and keeps the real line numbers', () => {
    const { rows } = parseBrandCsv('brand;spelling\n\nPringles;pringles\n');
    assert.equal(rows[0].line, 3);
  });

  it('uses the brand name as the spelling when the spelling is empty', () => {
    const { rows } = parseBrandCsv('brand;spelling\nOrbit;\n');
    assert.deepEqual(rows, [{ line: 2, brand: 'Orbit', spelling: 'Orbit' }]);
  });

  it('says what is wrong with a file without the columns, or a row without a brand', () => {
    assert.match(parseBrandCsv('name;word\nA;b\n').problems[0], /brand.*spelling/);
    const { rows, problems } = parseBrandCsv('brand;spelling\n;pringles\n');
    assert.deepEqual(rows, []);
    assert.match(problems[0], /line 2/);
  });
});

const stored: StoredBrandRow[] = [
  { id: 1, name: 'Milka', aliases: ['milka'] },
  { id: 2, name: 'Čedevita', aliases: ['cedevita'] },
];
const row = (brand: string, spelling: string, line = 2) => ({ line, brand, spelling });

describe('planning the import', () => {
  it('adds a new brand with its spelling', () => {
    const plan = planBrandImport([row('Pringles', 'pringles')], stored);
    assert.deepEqual(plan.newBrands, [{ name: 'Pringles', aliases: ['pringles'] }]);
    assert.deepEqual(plan.extraSpellings, []);
    assert.deepEqual(plan.skipped, []);
  });

  it('writes spellings the way names are compared', () => {
    const plan = planBrandImport([row('Tešanjski kiseljak', 'Tešanjski  Kiseljak')], stored);
    assert.deepEqual(plan.newBrands[0].aliases, ['tesanjski kiseljak']);
  });

  it('gives a new brand its own name as a spelling too', () => {
    const plan = planBrandImport([row('Dolce Gusto', 'dolce')], stored);
    assert.deepEqual(plan.newBrands[0].aliases, ['dolce gusto', 'dolce']);
  });

  it('adds a spelling to a brand that is already there, whatever capitals and accents', () => {
    const plan = planBrandImport([row('cedevita', 'cedevita go')], stored);
    assert.deepEqual(plan.newBrands, []);
    assert.deepEqual(plan.extraSpellings, [{ id: 2, name: 'Čedevita', added: ['cedevita go'], aliases: ['cedevita', 'cedevita go'] }]);
  });

  it('puts rows of one new brand together', () => {
    const plan = planBrandImport([row('Zbregov', 'z bregov'), row('Zbregov', 'zbregov', 3)], stored);
    assert.deepEqual(plan.newBrands, [{ name: 'Zbregov', aliases: ['zbregov', 'z bregov'] }]);
  });

  it('skips a spelling the brand has already', () => {
    const plan = planBrandImport([row('Milka', 'milka')], stored);
    assert.deepEqual(plan.skipped, [{ line: 2, brand: 'Milka', spelling: 'milka', reason: 'already-there' }]);
    assert.deepEqual(plan.extraSpellings, []);
  });

  it('skips a spelling that belongs to another brand', () => {
    const plan = planBrandImport([row('Milk Chocolate', 'milka')], stored);
    assert.equal(plan.skipped[0].reason, 'other-brand');
    assert.equal(plan.skipped[0].other, 'Milka');
    assert.deepEqual(plan.newBrands, []);
  });

  it('gives a spelling to the first brand that asks for it in the file', () => {
    const plan = planBrandImport([row('Alpha', 'same'), row('Beta', 'same', 3)], stored);
    assert.deepEqual(plan.newBrands, [{ name: 'Alpha', aliases: ['alpha', 'same'] }]);
    assert.equal(plan.skipped[0].reason, 'other-brand');
    assert.equal(plan.skipped[0].other, 'Alpha');
  });

  it('skips empty and too long values', () => {
    const plan = planBrandImport([row('Orbit', '!!!'), row('Orbit', 'x'.repeat(61), 3), row('B'.repeat(61), 'b', 4)], stored);
    assert.deepEqual(
      plan.skipped.map((s) => s.reason),
      ['empty', 'too-long', 'name-too-long'],
    );
    assert.deepEqual(plan.newBrands, []);
  });
});
