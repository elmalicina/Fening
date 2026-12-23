// Tests for the rules of the receipt page (ticket 17). Run: npm test
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  addReadReceipt,
  emptyLine,
  isCovered,
  linesToSend,
  toReceiptItem,
  validateLines,
  withoutUnusedOcrLines,
  type LineDraft,
} from './receiptForm.ts'
import type { ReadReceipt } from './receiptReader.ts'

const milk = { id: 7, name: 'Mlijeko', details: 'Meggle · 1 l', onlineStores: ['bingo'] }
const line = (changes: Partial<LineDraft> = {}): LineDraft => ({ ...emptyLine(), price: '1,89', product: milk, ...changes })

const receipt: ReadReceipt = {
  storeId: 'tropic',
  date: '2026-12-11',
  total: 3.1,
  lines: [
    { name: 'BARNI 150G', quantity: 1, unitPrice: 3.1, lineTotal: 3.1, nameUnsure: false, priceUnsure: false },
    { name: 'KAFA', quantity: null, unitPrice: null, lineTotal: null, nameUnsure: true, priceUnsure: true },
  ],
}

describe('addReadReceipt', () => {
  it('fills an empty form, with every line unticked', () => {
    const form = addReadReceipt({ storeId: '', date: '', lines: [] }, receipt)
    assert.equal(form.storeId, 'tropic')
    assert.equal(form.date, '2026-12-11')
    assert.deepEqual(
      form.lines.map((l) => [l.receiptName, l.price, l.ticked, l.nameUnsure, l.priceUnsure]),
      [
        ['BARNI 150G', '3,10', false, false, false],
        ['KAFA', '', false, true, true],
      ],
    )
  })

  it('never changes what the User already chose or typed', () => {
    const typed = line({ price: '9,99' })
    const form = addReadReceipt({ storeId: 'amko', date: '2026-12-01', lines: [typed] }, receipt)
    assert.equal(form.storeId, 'amko')
    assert.equal(form.date, '2026-12-01')
    assert.deepEqual(form.lines[0], typed)
    assert.equal(form.lines.length, 3)
  })

  it('leaves Store and date empty when OCR did not find them', () => {
    const form = addReadReceipt({ storeId: '', date: '', lines: [] }, { ...receipt, storeId: null, date: null })
    assert.deepEqual([form.storeId, form.date], ['', ''])
  })

  it('reading again replaces unused OCR lines and keeps ticked ones', () => {
    const first = addReadReceipt({ storeId: '', date: '', lines: [] }, receipt)
    first.lines[0].ticked = true
    const second = addReadReceipt(first, receipt)
    assert.deepEqual(
      second.lines.map((l) => [l.receiptName, l.ticked]),
      [['BARNI 150G', true], ['BARNI 150G', false], ['KAFA', false]],
    )
  })
})

describe('withoutUnusedOcrLines', () => {
  it('keeps lines added by hand, also unticked ones', () => {
    const byHand = line({ ticked: false })
    assert.deepEqual(withoutUnusedOcrLines([byHand, line({ receiptName: 'X', ticked: false })]), [byHand])
  })
})

describe('isCovered and linesToSend', () => {
  it('a Store with an online price for the Product covers the line', () => {
    assert.equal(isCovered(line(), 'bingo'), true)
    assert.equal(isCovered(line(), 'tropic'), false)
    assert.equal(isCovered(line({ kind: 'new' }), 'bingo'), false)
    assert.equal(isCovered(line({ product: null }), 'bingo'), false)
  })

  it('sends only ticked lines that are not covered', () => {
    const ticked = line()
    const lines = [ticked, line({ ticked: false })]
    assert.deepEqual(linesToSend(lines, 'tropic'), [ticked])
    assert.deepEqual(linesToSend(lines, 'bingo'), [])
  })
})

describe('validateLines', () => {
  it('finds nothing wrong with a complete line', () => {
    assert.deepEqual(validateLines([line()]), {})
  })

  it('asks for a price and a Product', () => {
    const empty = emptyLine()
    assert.deepEqual(Object.keys(validateLines([empty])[empty.key]), ['price', 'product'])
  })

  it('refuses the same Product twice, on the second line only', () => {
    const [first, second] = [line(), line()]
    const problems = validateLines([first, second])
    assert.equal(problems[first.key], undefined)
    assert.match(problems[second.key].product!, /already on another line/)
  })

  it('checks every field of a new Product; the barcode is optional', () => {
    const empty = line({ kind: 'new' })
    assert.deepEqual(Object.keys(validateLines([empty])[empty.key]), ['category', 'brand', 'name', 'size', 'unit'])
  })
})

describe('toReceiptItem', () => {
  it('sends only the id and price for an existing Product', () => {
    assert.deepEqual(toReceiptItem(line()), { price: 1.89, product_id: 7, receipt_line: null })
  })

  it('sends the name OCR read, so an approval can remember it (ticket 19)', () => {
    assert.equal(toReceiptItem(line({ receiptName: 'MLIJ.DUK.2,8%1L' })).receipt_line, 'MLIJ.DUK.2,8%1L')
  })

  it('tidies the values of a new Product', () => {
    const newProduct = { category: 'mlijeko', brand: ' Dukat ', name: ' Svježe mlijeko ', size: '0,5', unit: 'l', barcode: '4006381 333931' }
    const draft = line({ kind: 'new', newProduct })
    assert.deepEqual(validateLines([draft]), {})
    assert.deepEqual(toReceiptItem(draft), {
      price: 1.89,
      receipt_line: null,
      new_category: 'mlijeko',
      new_brand: 'Dukat',
      new_name: 'Svježe mlijeko',
      new_size: 0.5,
      new_unit: 'l',
      new_barcode: '4006381333931',
    })
  })

  it('sends no barcode when it is left empty', () => {
    const newProduct = { category: 'mlijeko', brand: 'Dukat', name: 'Mlijeko', size: '1', unit: 'l', barcode: ' ' }
    assert.equal((toReceiptItem(line({ kind: 'new', newProduct })) as { new_barcode: unknown }).new_barcode, null)
  })
})
