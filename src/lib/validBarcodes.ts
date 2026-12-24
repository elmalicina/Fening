// Scan page: keeps only the real product barcodes from what the barcode
// reader found in a picture. A picture can also hold a QR code, a store's own
// code, or stripes the reader misread by one digit. A barcode's last digit is a
// check digit (see scrapers/lib/barcode.ts), so a misread almost never passes.
// Pure logic, no browser, so it is tested in validBarcodes.test.ts.
import { normalizeBarcode } from '../../scrapers/lib/barcode.ts'

// Each barcode once, in the order it was found.
export function validBarcodes(values: string[]): string[] {
  const found: string[] = []
  for (const value of values) {
    const barcode = normalizeBarcode(value)
    if (barcode && !found.includes(barcode)) found.push(barcode)
  }
  return found
}
