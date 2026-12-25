import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { suggestBrands, suggestionsToCsv } from '../lib/brandSuggest.ts';
import { parseBrandCsv } from '../lib/brandImport.ts';

// Names are real ones from Tropic and Amko.
describe('suggesting brands from names that have none', () => {
  it('takes the words after the size as a brand', () => {
    const out = suggestBrands(['Cips original 40 gr Pringles', 'Cips paprika 165 gr Pringles'], []);
    assert.equal(out.length, 1);
    assert.equal(out[0].brand, 'Pringles');
    assert.equal(out[0].spelling, 'pringles');
  });

  it('counts the names that have the spelling anywhere, as the matcher will', () => {
    const out = suggestBrands(
      ['Cips original 40 gr Pringles', 'Cips paprika 165 gr Pringles', 'Čips original Pringles 40g', 'Cips slani 60g'],
      [],
      { min: 2 },
    );
    assert.equal(out[0].products, 3);
    assert.equal(out[0].examples.length, 2);
    assert.ok(out[0].examples.every((example) => example.toLowerCase().includes('pringles')));
  });

  it('writes an all-capitals brand as a normal name', () => {
    const out = suggestBrands(['KEKS NAPOLATANKE KAKAO&NARA. 130g ŠTARK', 'KEKS MOTO 96g ŠTARK'], []);
    assert.equal(out[0].brand, 'Štark');
    assert.equal(out[0].spelling, 'stark');
  });

  it('keeps a brand of more than one word together', () => {
    const out = suggestBrands(
      ['Cokolada mliijecni krem 100 g Najljepse Zelje', 'Cokolada mini sa mlijecnim kremom 150 gr Najljepse zelje'],
      [],
    );
    assert.equal(out[0].spelling, 'najljepse zelje');
  });

  it('uses the way it is written most often', () => {
    const out = suggestBrands(['Stapici 40 g Pardon', 'Pereci 95g Pardon', 'PERECI SLANI 95g PARDON'], []);
    assert.equal(out[0].brand, 'Pardon');
  });

  it('does not suggest a word seen once, or fewer products than the minimum', () => {
    assert.deepEqual(suggestBrands(['Cips 40 g Pringles'], [], { min: 1 }), []);
    assert.deepEqual(suggestBrands(['Cips 40 g Pringles', 'Cips 60 g Pringles'], [], { min: 3 }), []);
  });

  it('does not suggest a brand that is already known', () => {
    const known = [{ name: 'Milka', aliases: ['milka'] }];
    assert.deepEqual(suggestBrands(['Cokolada 100g Milka', 'Cokolada 80g Milka'], known), []);
  });

  it('leaves out words that are not brands', () => {
    const names = ['Bombone 100g mix', 'Keks 50 g mix', 'Sok 1 l m m', 'Sok 2 l m m', 'Voce 1 kg 2', 'Voce 2 kg 2'];
    assert.deepEqual(suggestBrands(names, []), []);
  });

  it('puts the spelling found in most names first', () => {
    const out = suggestBrands(['A 10 g Aaa', 'B 10 g Aaa', 'C 10 g Bbb', 'D 10 g Bbb', 'E 10 g Bbb', 'Bbb mix 20 g'], []);
    assert.deepEqual(
      out.map((s) => s.spelling),
      ['bbb', 'aaa'],
    );
  });
});

describe('the suggestion file', () => {
  const suggestions = [{ brand: 'Štark', spelling: 'stark', products: 12, examples: ['Keks 96g ŠTARK', 'Flips; "mini" 40 g Stark'] }];

  it('opens in Excel: UTF-8 mark, commas, quoted cells', () => {
    const csv = suggestionsToCsv(suggestions);
    assert.ok(csv.startsWith('\uFEFFbrand,spelling,products,examples\r\n'));
    assert.ok(csv.includes('"Keks 96g ŠTARK | Flips; ""mini"" 40 g Stark"'));
  });

  it('uses semicolons when Excel is set to them (Bosnian settings)', () => {
    const csv = suggestionsToCsv(suggestions, ';');
    assert.ok(csv.startsWith('\uFEFFbrand;spelling;products;examples\r\n'));
    assert.deepEqual(parseBrandCsv(csv).rows, [{ line: 2, brand: 'Štark', spelling: 'stark' }]);
  });

  it('can be read back by the import', () => {
    const { rows, problems } = parseBrandCsv(suggestionsToCsv(suggestions));
    assert.deepEqual(problems, []);
    assert.deepEqual(rows, [{ line: 2, brand: 'Štark', spelling: 'stark' }]);
  });
});
