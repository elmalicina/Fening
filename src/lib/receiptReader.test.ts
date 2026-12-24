// Tests for reading receipt text (ticket 17). Run: npm test
// The two real samples come from the OCR spike (ticket 06).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { readReceipt, type OcrRow } from './receiptReader.ts'

// The samples were saved as text: one row per line, pieces separated by
// three spaces. The confidence was not saved, so we use 1 (sure).
function toRows(text: string): OcrRow[] {
  return text.split(/\r?\n/).map((line) =>
    line
      .split(/\s{3,}/)
      .filter((piece) => piece.trim() !== '')
      .map((piece) => ({ text: piece, confidence: 1 })),
  )
}

const sample = (file: string) =>
  toRows(readFileSync(new URL(`../../docs/ocr-samples/${file}`, import.meta.url), 'utf8'))

// Short form of the lines: [name, quantity, unit price, line total]
const short = (rows: OcrRow[]) =>
  readReceipt(rows).lines.map((line) => [line.name, line.quantity, line.unitPrice, line.lineTotal])

// A small made-up receipt around the given product rows
const receipt = (products: string, total: string) =>
  toRows(`BINGO\nBF:1\n11.12.2026.14:36\n${products}\nUE:17,00%\nTOTAL:   ${total}`)

describe('readReceipt with the real samples', () => {
  it('reads the Bingo receipt', () => {
    const result = readReceipt(sample('bingo-01-paddle.txt'))
    assert.equal(result.storeId, 'bingo')
    assert.equal(result.date, '2026-12-11')
    assert.equal(result.total, 5.85)
    assert.deepEqual(short(sample('bingo-01-paddle.txt')), [
      ['CIPS 90G PAPRIKA TUBA CIPS0', 1, 3.2, 3.2],
      ['BOMBONE GUMENE 80G BEBETO PEA', 1, 1.1, 1.1],
      ['COKOLADA 50G SNICKERS', 1, 1.55, 1.55],
    ])
    assert.ok(result.lines.every((line) => !line.priceUnsure))
  })

  it('reads the Konzum receipt, where prices are on the wrong rows', () => {
    const result = readReceipt(sample('konzum-01-paddle.txt'))
    assert.equal(result.storeId, null) // OCR lost the row with the name
    assert.equal(result.date, '2026-12-11')
    assert.equal(result.total, 7.05) // TOTAL is empty, so UKUPNO is used
    assert.deepEqual(short(sample('konzum-01-paddle.txt')), [
      ['BARNI COKOLADA 150G', 1, 3.1, 3.1],
      ['DESERT COK ZC 15G', 2, 0.95, 1.9], // one piece costs 0.95, not 1.90
      ['PATOS ROLL 100G', 1, 1.95, 1.95],
      ['URECICA PE MALA', 1, 0.1, 0.1],
    ])
    assert.ok(result.lines.every((line) => !line.priceUnsure))
  })
})

describe('readReceipt when something is unclear', () => {
  it('works out the prices from the line totals when OCR missed one', () => {
    // the unit price of KAFA is missing, so no unit price can be placed
    const rows = receipt('KAFA 100G\n1.000X   2,00E\nSOK 1L\n1.000X   3,00   3,00E', '5,00')
    assert.deepEqual(short(rows), [
      ['KAFA 100G', 1, 2, 2],
      ['SOK 1L', 1, 3, 3],
    ])
    assert.ok(readReceipt(rows).lines.every((line) => line.priceUnsure))
  })

  it('works out the price when a stray number follows it', () => {
    const rows = receipt('KAFA 100G\n2,000   X 1,89 1   3,78E\nSOK 1L\n1,000X   3,00   3,00E', '6,78')
    assert.deepEqual(short(rows), [
      ['KAFA 100G', 2, 1.89, 3.78],
      ['SOK 1L', 1, 3, 3],
    ])
    assert.ok(readReceipt(rows).lines.every((line) => line.priceUnsure))
  })

  it('leaves the price empty when it cannot be worked out exactly', () => {
    // weighed goods, a total that does not divide into whole cents, quantity 0
    for (const [quantity, total] of [['0,532', '1,01'], ['3,000', '1,00'], ['0,000', '1,00']]) {
      const rows = receipt(`BANANE\n${quantity}X   X 1,89 1   ${total}E`, total)
      assert.deepEqual(short(rows), [['BANANE', Number(quantity.replace(',', '.')), null, Number(total.replace(',', '.'))]])
    }
  })

  it('leaves the price empty when the line totals cannot be placed either', () => {
    const rows = receipt('KAFA 100G\n1,000X   X 2,00 1\nSOK 1L\n1,000X   3,00   3,00E', '5,00')
    assert.deepEqual(short(rows), [
      ['KAFA 100G', 1, null, null],
      ['SOK 1L', 1, null, null],
    ])
  })

  it('marks only the line where quantity x price is not the line total', () => {
    const rows = receipt('KAFA 100G\n1.000X   2,50   2,00E\nSOK 1L\n1.000X   3,00   3,00E', '5,00')
    assert.deepEqual(
      readReceipt(rows).lines.map((line) => line.priceUnsure),
      [true, false],
    )
  })

  it('marks every price when the lines do not add up to the total', () => {
    const rows = receipt('KAFA 100G\n1.000X   2,00   2,00E', '9,00')
    assert.equal(readReceipt(rows).lines[0].priceUnsure, true)
  })

  it('marks every price when the total could not be read', () => {
    const rows = receipt('KAFA 100G\n1.000X   2,00   2,00E', '')
    assert.equal(readReceipt(rows).total, null)
    assert.equal(readReceipt(rows).lines[0].priceUnsure, true)
  })

  it('marks weighed goods, because their price is per kg', () => {
    const rows = receipt('BANANE\n0,500X   3,00   1,50E', '1,50')
    assert.deepEqual(short(rows), [['BANANE', 0.5, 3, 1.5]])
    assert.equal(readReceipt(rows).lines[0].priceUnsure, true)
  })

  it('marks values OCR itself was not sure about', () => {
    const rows = receipt('KAFA 100G\n1.000X   2,00   2,00E', '2,00')
    rows[3][0].confidence = 0.5 // the name
    rows[4][1].confidence = 0.5 // the unit price
    const [line] = readReceipt(rows).lines
    assert.equal(line.nameUnsure, true)
    assert.equal(line.priceUnsure, true)
  })
})

describe('readReceipt with odd text', () => {
  it('accepts two numbers in one piece and ignores QR code noise', () => {
    const rows = receipt('KAFA 100G\n口   2.000x 1,00 2 .00E\n回', '2,00')
    assert.deepEqual(short(rows), [['KAFA 100G', 2, 1, 2]])
    assert.equal(readReceipt(rows).lines[0].priceUnsure, false)
  })

  it('ignores a stray X or symbol next to a price', () => {
    const products = (price: string) => `KAFA 100G\n1,000X   三   3,10   3,10E\nSOK 1L\n2,000X   ${price}   1,90E`
    for (const price of ['X 0,95', 'X0,95', '三 0,95', '0,95 *']) {
      const rows = receipt(products(price), '5,00')
      assert.deepEqual(short(rows), [
        ['KAFA 100G', 1, 3.1, 3.1],
        ['SOK 1L', 2, 0.95, 1.9],
      ])
      assert.ok(readReceipt(rows).lines.every((line) => !line.priceUnsure))
    }
  })

  it('does not take a price out of a piece with other letters', () => {
    const rows = receipt('KAFA 100G\n1,000X   AB 2,00   2,00E', '2,00')
    // 2 is worked out from the line total, so it is marked unsure
    assert.deepEqual(short(rows), [['KAFA 100G', 1, 2, 2]])
    assert.equal(readReceipt(rows).lines[0].priceUnsure, true)
  })

  it('does not accept a date that does not exist', () => {
    assert.equal(readReceipt(toRows('BF:1\n32.12.2026.14:36')).date, null)
    assert.equal(readReceipt(toRows('BF:1\n31.02.2026.14:36')).date, null)
  })

  it('finds nothing in empty or unrelated text', () => {
    const nothing = { storeId: null, date: null, total: null, lines: [] }
    assert.deepEqual(readReceipt([]), nothing)
    assert.deepEqual(readReceipt(toRows('Hello world\nThis is not a receipt')), nothing)
  })
})
