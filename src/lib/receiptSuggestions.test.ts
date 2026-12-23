// Tests for the Product suggestions on receipt lines (ticket 18). Run: npm test
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { readReceipt } from './receiptReader.ts'
import {
  aliasProductId,
  prepareProducts,
  receiptKey,
  suggestProducts,
  suggestWithAlias,
  type ReceiptAlias,
  type SuggestionProduct,
} from './receiptSuggestions.ts'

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

// Ticket 19: names an Admin approved earlier
const alias = (storeId: string, receiptLine: string, productId: number, updatedAt = '2026-12-20T10:00:00Z'): ReceiptAlias => ({
  storeId,
  receiptLine,
  productId,
  updatedAt,
})

describe('receiptKey', () => {
  it('ignores dots, spaces and capitals', () => {
    assert.equal(receiptKey('MLIJ.DUK.2,8%1L'), receiptKey('mlij duk 2,8% 1l'))
  })

  it('keeps the package size apart', () => {
    assert.notEqual(receiptKey('MILKA 100G'), receiptKey('MILKA 300G'))
  })
})

describe('aliasProductId', () => {
  it('finds the Product remembered for the same name at the same Store', () => {
    assert.equal(aliasProductId('Mlij.Duk. 2,8% 1L', 'bingo', [alias('bingo', 'MLIJ.DUK.2,8%1L', 1)]), 1)
  })

  it('ignores a name remembered at another Store', () => {
    assert.equal(aliasProductId('MLIJ.DUK.2,8%1L', 'tropic', [alias('bingo', 'MLIJ.DUK.2,8%1L', 1)]), null)
  })

  it('uses the newest approval when two spellings of one name were approved', () => {
    const aliases = [
      alias('bingo', 'MLIJ.DUK.2,8%1L', 1, '2026-12-20T10:00:00Z'),
      alias('bingo', 'MLIJ DUK 2,8% 1L', 2, '2026-12-21T10:00:00Z'),
    ]
    assert.equal(aliasProductId('MLIJ.DUK.2,8%1L', 'bingo', aliases), 2)
  })
})

describe('suggestWithAlias', () => {
  const prepared = prepareProducts(shop)

  it('puts the remembered Product first, even when its name looks different', () => {
    // the name fits Dukat (1) best, but an Admin linked it to Meggle (2)
    const result = suggestWithAlias('MLIJ.DUK.2,8%1L', 'bingo', prepared, [alias('bingo', 'MLIJ.DUK.2,8%1L', 2)])
    assert.equal(result.fromAlias, true)
    assert.equal(result.products[0].id, 2)
    assert.equal(result.products.filter((p) => p.id === 2).length, 1) // not shown twice
  })

  it('shows a remembered Product that the name alone would not suggest', () => {
    const result = suggestWithAlias('KOKICE XL', 'bingo', prepared, [alias('bingo', 'KOKICE XL', 10)])
    assert.deepEqual(
      result.products.map((p) => p.id),
      [10],
    )
  })

  it('keeps the usual suggestions without an alias, or with one from another Store', () => {
    const usual = suggest('MLIJ.DUK.2,8%1L', shop)
    const result = suggestWithAlias('MLIJ.DUK.2,8%1L', 'tropic', prepared, [alias('bingo', 'MLIJ.DUK.2,8%1L', 2)])
    assert.equal(result.fromAlias, false)
    assert.deepEqual(
      result.products.map((p) => p.id),
      usual,
    )
  })

  it('stays within the limit', () => {
    const result = suggestWithAlias('MLIJEKO 2,8% 1L', 'bingo', prepared, [alias('bingo', 'MLIJEKO 2,8% 1L', 9)], 2)
    assert.equal(result.products.length, 2)
    assert.equal(result.products[0].id, 9)
  })
})

