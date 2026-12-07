import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { checkBarcode, gtinCheckDigit, normalizeBarcode } from '../lib/barcode.ts';

describe('barcode validation', () => {
  it('accepts valid EAN-13, UPC-A (GTIN-12) and EAN-8 codes', () => {
    assert.deepEqual(checkBarcode('4006381333931'), { valid: true, gtin14: '04006381333931' });
    assert.deepEqual(checkBarcode('036000291452'), { valid: true, gtin14: '00036000291452' });
    assert.deepEqual(checkBarcode('96385074'), { valid: true, gtin14: '00000096385074' });
  });

  it('computes the GS1 check digit', () => {
    assert.equal(gtinCheckDigit('400638133393'), 1);
    assert.equal(gtinCheckDigit('03600029145'), 2);
  });

  it('rejects a wrong check digit', () => {
    assert.deepEqual(checkBarcode('4006381333932'), { valid: false, reason: 'wrong check digit' });
  });

  it('keeps leading zeros because barcodes stay strings', () => {
    assert.equal(normalizeBarcode('036000291452'), '036000291452');
    assert.equal(normalizeBarcode(' 4006381-333931 '), '4006381333931');
  });

  it('rejects numbers (leading zeros would already be lost)', () => {
    assert.equal(checkBarcode(4006381333931).valid, false);
  });

  it('never treats store article codes (SKUs) as barcodes', () => {
    for (const sku of ['311407', '112755', '97691']) assert.equal(normalizeBarcode(sku), null);
  });

  it('rejects missing, non-digit, all-zero and store-internal codes', () => {
    assert.equal(checkBarcode(undefined).valid, false);
    assert.equal(checkBarcode('').valid, false);
    assert.equal(checkBarcode('40063813339A1').valid, false);
    assert.equal(checkBarcode('00000000').valid, false);
    // prefix 2xx = restricted circulation (printed by the store itself, e.g. weighed goods)
    assert.deepEqual(checkBarcode('2000000000015'), { valid: false, reason: 'store-internal (restricted circulation) code' });
  });
});
