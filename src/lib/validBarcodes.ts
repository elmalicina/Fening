import { normalizeBarcode } from '../../scrapers/lib/barcode.ts'

export function validBarcodes(values: string[]): string[] {
  const found: string[] = []
  for (const value of values) {
    const barcode = normalizeBarcode(value)
    if (barcode && !found.includes(barcode)) found.push(barcode)
  }
  return found
}
