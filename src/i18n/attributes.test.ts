import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ATTRIBUTE_VALUES_EN } from './attributes.ts'

const EXPECTED: Record<string, string> = {
  'bijeli i svježi': 'white and fresh',
  'tvrdi i polutvrdi': 'hard and semi-hard',
  topljeni: 'processed',
  namaz: 'spread',
  surutka: 'whey',
  'kisela pavlaka': 'sour cream',
  šlag: 'whipped cream',
  'za kuhanje': 'cooking cream',
  mileram: 'mileram',
  mladi: 'young',
  zreli: 'aged',
  'mliječna / ostala': 'milk / other',
  bijela: 'white',
  tamna: 'dark',
  'praline i bombonjere': 'pralines and boxed chocolates',
  dražeje: 'dragées',
  'sa šećerom': 'with sugar',
  'bez šećera': 'sugar-free',
  keks: 'biscuits',
  kolači: 'cakes',
  'kroasani i štrudle': 'croissants and strudels',
  medenjaci: 'gingerbread',
  napolitanke: 'wafers',
  'piškote i biskviti': 'sponge fingers and biscuits',
  rolati: 'rolls',
  čips: 'crisps',
  'flips i smoki': 'puffs and corn snacks',
  kikiriki: 'peanuts',
  kokice: 'popcorn',
  'krekeri i pereci': 'crackers and pretzels',
  'orašasti plodovi i sjemenke': 'nuts and seeds',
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
