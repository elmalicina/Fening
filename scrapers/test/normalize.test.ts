import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { detectBrand, diceSimilarity, foldDiacritics, nameTokens, normalizeText } from '../lib/normalize.ts';

describe('product name normalization', () => {
  it('removes diacritics', () => {
    assert.equal(foldDiacritics('Šećer Žito Đurđevak čaj'), 'Secer Zito Djurdjevak caj');
  });

  it('normalizes case, decimal commas and punctuation', () => {
    assert.equal(normalizeText('MLIJEKO Dukat 3,8%mm 1l'), 'mlijeko dukat 3.8% mm 1l');
    assert.equal(normalizeText('Mlijeko 2.8%m.m. 1 l'), 'mlijeko 2.8% m m 1 l');
    assert.equal(normalizeText("Maslac z'bregov 250g"), 'maslac z bregov 250g');
    assert.equal(normalizeText('Ulje 5+1L, Zvijezda.'), 'ulje 5+1l zvijezda');
  });

  it('detects brands, including store typos and the longest alias', () => {
    assert.equal(detectBrand('Šećer sitni Agrald 1kg')?.name, 'Agragold');
    assert.equal(detectBrand('JOGURT 2.8% 250g MOJA KRAVICA')?.name, 'Moja Kravica');
    assert.equal(detectBrand('Tjestenina Fussili 400g Pasta Rico')?.alias, 'pasta rico');
  });

  it('returns null for an unknown brand', () => {
    assert.equal(detectBrand('Hljeb planinski'), null);
  });

  it('uses the list of brands it is given instead of the built-in one', () => {
    const brands = [{ name: 'Pomorze', aliases: ['pomorze', 'pomorzanka'] }];
    assert.equal(detectBrand('Gouda Pomorzanka 200 g', brands)?.name, 'Pomorze');
    assert.equal(detectBrand('Mlijeko Meggle 1l', brands), null); // Meggle is only in the built-in list
  });

  it('extracts the same words whatever the word order, size or brand position', () => {
    const a = nameTokens('Tjestenina Fusilli 98 400 g Filiz', 'filiz');
    const b = nameTokens('Tjestenina Filiz 98 Fusilli 400 g', 'filiz');
    assert.deepEqual(a, b);
    assert.deepEqual(nameTokens('Mlijeko Meggle 2.8% m.m. 1l', 'meggle'), ['2.8%', 'mlijeko']);
  });

  it('scores word similarity (Dice)', () => {
    assert.equal(diceSimilarity(['a', 'b'], ['a', 'b']), 1);
    assert.equal(diceSimilarity(['a', 'b'], ['c']), 0);
    assert.equal(diceSimilarity(['jogurt', 'jagoda'], ['jogurt', 'vanilija']), 0.5);
    assert.equal(diceSimilarity([], []), 1);
  });
});
