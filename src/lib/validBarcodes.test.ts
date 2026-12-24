// Tests for keeping only real product barcodes from what the barcode reader found.
// Run: npm test
// The codes are real ones: 3870281009576 (EAN-13), 96385074 (EAN-8), 036000291452 (UPC-A).
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { validBarcodes } from './validBarcodes.ts'

describe('validBarcodes', () => {
  it('keeps EAN-13, EAN-8 and UPC-A barcodes with a correct check digit', () => {
    assert.deepEqual(validBarcodes(['3870281009576', '96385074', '036000291452']), [
      '3870281009576',
      '96385074',
      '036000291452',
    ])
  })

  it('drops a barcode with a wrong check digit (a misread stripe)', () => {
    assert.deepEqual(validBarcodes(['3870281009577', '12345678']), [])
  })

  it('drops a store’s own code (it means different things in different stores)', () => {
    assert.deepEqual(validBarcodes(['2000000000015']), [])
  })

  it('drops text that is not a barcode number, for example a QR code on the package', () => {
    assert.deepEqual(validBarcodes(['https://example.com/product/1', '38702810095AB', '']), [])
  })

  it('returns each barcode once, in the order it was found', () => {
    assert.deepEqual(validBarcodes(['96385074', '3870281009576', '96385074']), ['96385074', '3870281009576'])
  })

  it('returns nothing when the reader found nothing', () => {
    assert.deepEqual(validBarcodes([]), [])
  })
})
