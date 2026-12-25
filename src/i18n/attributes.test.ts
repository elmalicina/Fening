// The English names of the words in the titles of search groups (src/i18n/attributes.ts).
// The words are the ones the scraper writes into variant_key for the sweets and dairy categories,
// read from the database on 2026-12-25. Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ATTRIBUTE_VALUES_EN } from './attributes.ts'

const EXPECTED: Record<string, string> = {
  // cheese
  'bijeli i svježi': 'white and fresh',
  'tvrdi i polutvrdi': 'hard and semi-hard',
  topljeni: 'processed',
  namaz: 'spread',
  // kefir
  surutka: 'whey',
  // cream
  'kisela pavlaka': 'sour cream',
  šlag: 'whipped cream',
  'za kuhanje': 'cooking cream',
  mileram: 'mileram',
  // clotted cream
  mladi: 'young',
  zreli: 'aged',
  // chocolate
  'mliječna / ostala': 'milk / other',
  bijela: 'white',
  tamna: 'dark',
  'praline i bombonjere': 'pralines and boxed chocolates',
  dražeje: 'dragées',
  'sa šećerom': 'with sugar',
  'bez šećera': 'sugar-free',
  // biscuits
  keks: 'biscuits',
  kolači: 'cakes',
  'kroasani i štrudle': 'croissants and strudels',
  medenjaci: 'gingerbread',
  napolitanke: 'wafers',
  'piškote i biskviti': 'sponge fingers and biscuits',
  rolati: 'rolls',
  // salty snacks
  čips: 'crisps',
  'flips i smoki': 'puffs and corn snacks',
  kikiriki: 'peanuts',
  kokice: 'popcorn',
  'krekeri i pereci': 'crackers and pretzels',
  'orašasti plodovi i sjemenke': 'nuts and seeds',
  // candy
  bombone: 'candy',
  'gumene i žele': 'gummies and jellies',
  lizala: 'lollipops',
  'žvakaće gume': 'chewing gum',
}

describe('English names for the sweets and dairy attributes', () => {
  for (const [word, english] of Object.entries(EXPECTED)) {
    it(`${word} -> ${english}`, () => {
      assert.equal(ATTRIBUTE_VALUES_EN[word], english)
    })
  }
})
