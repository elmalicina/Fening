// Tests for finding a barcode in the text of a photo (barcode scan page). Run: npm test
// The barcodes below are real ones (their check digit is right):
//   3870281009576 = Tropic rice (EAN-13), 96385074 = a valid EAN-8.
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { barcodesFromText } from './barcodeFromText.ts'
import type { OcrRow } from './receiptReader.ts'

// One row per line, one piece per text (confidence 1 = sure)
const rows = (...lines: string[][]): OcrRow[] => lines.map((line) => line.map((text) => ({ text, confidence: 1 })))

describe('barcodesFromText', () => {
  it('finds the number printed under the stripes', () => {
    assert.deepEqual(barcodesFromText(rows(['3870281009576'])), ['3870281009576'])
  })

  it('reads a number that is printed with spaces, like "3 870281 009576"', () => {
    assert.deepEqual(barcodesFromText(rows(['3 870281 009576'])), ['3870281009576'])
  })

  it('joins a number that the reader cut into two pieces', () => {
    assert.deepEqual(barcodesFromText(rows(['3', '870281009576'])), ['3870281009576'])
  })

  it('finds the number among other words on the package', () => {
    assert.deepEqual(barcodesFromText(rows(['Riza okruglo zrno'], ['800 g', 'EAN 3870281009576'])), ['3870281009576'])
  })

  it('finds an EAN-8', () => {
    assert.deepEqual(barcodesFromText(rows(['96385074'])), ['96385074'])
  })

  it('ignores a number with a wrong check digit (a misread digit)', () => {
    assert.deepEqual(barcodesFromText(rows(['3870281009577'])), [])
  })

  it('ignores numbers of the wrong length (prices, weights, dates)', () => {
    assert.deepEqual(barcodesFromText(rows(['1.49 KM'], ['800 g'], ['22.12.2026'], ['1234567'])), [])
  })

  it('does not glue the digits of two different lines together', () => {
    assert.deepEqual(barcodesFromText(rows(['387028'], ['1009576'])), [])
  })

  it('returns each barcode once, in the order it was read', () => {
    assert.deepEqual(barcodesFromText(rows(['96385074'], ['3870281009576'], ['96385074'])), [
      '96385074',
      '3870281009576',
    ])
  })

  it('returns nothing when there is no text', () => {
    assert.deepEqual(barcodesFromText([]), [])
  })
})
