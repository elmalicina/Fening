// Tests for the Product suggestions on receipt lines (ticket 18). Run: npm test
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { readReceipt } from './receiptReader.ts'
import { prepareProducts, suggestProducts, type SuggestionProduct } from './receiptSuggestions.ts'

const product = (id: number, name: string, brand: string | null, size_label: string | null): SuggestionProduct => ({
  id,
  name,
  brand,
  size_label,
})

// The ids of the suggestions, best first
const suggest = (receiptName: string, products: SuggestionProduct[], limit?: number) =>
  suggestProducts(receiptName, prepareProducts(products), limit).map((p) => p.id)

// Names the way the Stores write them
const shop = [
  product(1, 'Mlijeko trajno 2.8%m.m 1 l Dukat', 'Dukat', '1 l'),
  product(2, 'Mlijeko 2.8%m.m. 1 l Meggle', 'Meggle', '1 l'),
  product(3, 'Mlijeko trajno 2.8%m.m 0,5 l Dukat', 'Dukat', '500 ml'),
  product(4, 'Jogurt Dukat 2,8% mm 330g', 'Dukat', '330 g'),
  product(5, 'Voda Leda 1,5l', null, '1.5 l'),
  product(6, 'Čokolada Snickers 50g', 'Snickers', '50 g'),
  product(7, 'Čips Tuba paprika 90g', null, '90 g'),
  product(8, 'Bebeto bombone gumene 80 g', null, '80 g'),
  product(9, 'Barni čokolada 150 g', null, '150 g'),
  product(10, 'Patos rolls 100g', null, '100 g'),
]

describe('suggestProducts', () => {
  it('understands shortened words without spaces', () => {
    assert.equal(suggest('MLIJ.DUK.2,8%1L', shop)[0], 1)
  })

  it('puts the same package size before another size', () => {
    const ids = suggest('MLIJEKO TRAJNO DUKAT 2,8% 0,5L', shop)
    assert.equal(ids[0], 3)
    assert.ok(ids.includes(1)) // the other size is still offered, lower
  })

  it('sees "0.5 l" and "500 ml" as the same size', () => {
    const products = [product(1, 'Sok Jabuka', null, '1 l'), product(2, 'Sok Jabuka', null, '0.5 l')]
    assert.deepEqual(suggest('SOK JABUKA 500ML', products), [2, 1])
  })

  it('ignores č, ć, š, ž and đ', () => {
    assert.equal(suggest('COKOLADA SNICKERS', shop)[0], 6)
  })

  it('puts a whole word before the beginning of another word', () => {
    const products = [product(1, 'Siroki rezanci', null, null), product(2, 'Sir rezanci', null, null)]
    assert.deepEqual(suggest('SIR REZANCI', products), [2, 1])
  })

  it('does not suggest a Product that shares only a number or a size', () => {
    assert.deepEqual(suggest('PAVLAKA 2,8% 1L', shop), [])
  })

  it('never takes one number for the beginning of another', () => {
    const products = [product(1, 'Brasno T 500', null, null), product(2, 'Brasno T 50', null, null)]
    assert.equal(suggest('BRASNO T 50', products)[0], 2)
  })

  it('returns at most the limit, older Products first on a tie', () => {
    const products = [3, 1, 2].map((id) => product(id, 'Mlijeko', null, null))
    assert.deepEqual(suggest('MLIJEKO', products, 2), [1, 2])
    assert.equal(suggest('MLIJEKO', [1, 2, 3, 4, 5, 6].map((id) => product(id, 'Mlijeko', null, null))).length, 5)
  })

  it('suggests nothing for an unreadable name', () => {
    assert.deepEqual(suggest('', shop), [])
    assert.deepEqual(suggest('URECICA PE MALA', shop), [])
  })
})

// The real receipts from the OCR spike (ticket 06), read by receiptReader.ts
describe('suggestProducts with the real samples', () => {
  const firstSuggestions = (file: string) => {
    const text = readFileSync(new URL(`../../docs/ocr-samples/${file}`, import.meta.url), 'utf8')
    const rows = text.split(/\r?\n/).map((line) =>
      line
        .split(/\s{3,}/)
        .filter((piece) => piece.trim() !== '')
        .map((piece) => ({ text: piece, confidence: 1 })),
    )
    return readReceipt(rows).lines.map((line) => [line.name, suggest(line.name, shop)[0]])
  }

  it('finds the Products of the Bingo receipt', () => {
    assert.deepEqual(firstSuggestions('bingo-01-paddle.txt'), [
      ['CIPS 90G PAPRIKA TUBA CIPS0', 7],
      ['BOMBONE GUMENE 80G BEBETO PEA', 8],
      ['COKOLADA 50G SNICKERS', 6],
    ])
  })

  it('finds the Products of the Konzum receipt that Fening has', () => {
    const found = firstSuggestions('konzum-01-paddle.txt')
    assert.deepEqual(found[0], ['BARNI COKOLADA 150G', 9])
    assert.deepEqual(found[2], ['PATOS ROLL 100G', 10])
    assert.deepEqual(found[3], ['URECICA PE MALA', undefined]) // a bag, not a Product
  })
})
