// Barcode scan page: finds the barcode in the text that the reader (PaddleOCR)
// got from a photo. A barcode has its number printed under the stripes, so we
// look for that number. Pure logic, no browser or database, so it is tested
// in barcodeFromText.test.ts.
//
// The reader can misread a digit. That is safe: a barcode's last digit is a
// check digit (see scrapers/lib/barcode.ts), so a wrong number almost never
// passes the check. Only numbers that pass are returned.
import { normalizeBarcode } from '../../scrapers/lib/barcode.ts'
import type { OcrRow } from './receiptReader.ts'

// A run of digits that may have single spaces or dashes inside, "3 870281 009576"
const DIGIT_RUN = /\d(?:[ -]?\d)*/g
// A piece that has nothing but digits (and spaces or dashes)
const ONLY_DIGITS = /^[\d\s-]+$/

const digitsOf = (text: string) => text.replace(/\D/g, '')

// The valid barcodes in the text, each once, in the order they were read.
export function barcodesFromText(rows: OcrRow[]): string[] {
  const found: string[] = []
  const add = (candidate: string) => {
    const barcode = normalizeBarcode(candidate)
    if (barcode && !found.includes(barcode)) found.push(barcode)
  }

  for (const row of rows) {
    // every run of digits inside one piece of text
    for (const piece of row) {
      for (const run of piece.text.match(DIGIT_RUN) ?? []) add(digitsOf(run))
    }
    // The reader sometimes cuts one number into pieces, so pieces that sit
    // next to each other and are only digits are tried joined. Never across rows.
    let joined = ''
    for (const piece of [...row, null]) {
      if (piece && ONLY_DIGITS.test(piece.text)) {
        joined += digitsOf(piece.text)
        continue
      }
      add(joined)
      joined = ''
    }
  }
  return found
}
