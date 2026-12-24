// Ticket 17: turns the text OCR read from a receipt photo into a date, a
// Store and product lines. This file only works on text: it never runs OCR
// and never asks Supabase, so it is easy to test (receiptReader.test.ts).
//
// The problem: OCR often puts a number on a neighbouring row, for example
//
//   BARNI COKOLADA 150G
//   1.000X
//   DESERT COK ZC 15G   3,10   3,10E      <- 3,10 belongs to BARNI
//
// The idea: the rows get mixed up, but the ORDER does not. So we make four
// lists (names, quantities, unit prices, line totals) from top to bottom, and
// the first name belongs to the first quantity, the first price, and so on.
//
// Then we check the result with maths:
// - quantity x unit price must be the line total
// - all line totals together must be the receipt total
// A value that fails a check is marked unsure. A unit price we cannot place is
// worked out from the line total when that is exact, and marked unsure. Any
// other value we cannot place is left empty (null), never guessed. The User
// confirms everything anyway.

// One piece of text as the OCR library returns it. confidence is 0 to 1.
export type OcrPiece = { text: string; confidence: number }
// One row of the receipt: its pieces from left to right.
export type OcrRow = OcrPiece[]

export type ReceiptLine = {
  name: string
  quantity: number | null
  unitPrice: number | null // KM for one piece: this is the price to submit
  lineTotal: number | null
  nameUnsure: boolean
  priceUnsure: boolean
}

export type ReadReceipt = {
  storeId: string | null // only a suggestion, the User chooses the Store
  date: string | null // 'YYYY-MM-DD'
  total: number | null
  lines: ReceiptLine[]
}

// Pieces below this confidence are marked unsure (the same limit as in the
// ticket 06 test page).
const UNSURE_BELOW = 0.8

// Store ids from the stores table, with the word to look for on the receipt.
const STORE_WORDS: [id: string, word: string][] = [
  ['bingo', 'BINGO'],
  ['amko', 'AMKO'],
  ['tropic', 'TROPIC'],
]

// Rows just above the products: tax ids, the receipt number and the date.
const HEADER_ROW = /^(JIB|JB|PIB|IBFM|BF)\s*:|^FISKALNI|\d{2}\.\d{2}\.\d{4}/
// Rows just below the products: VAT percent, base amount, VAT, total, paid.
// OCR reads V as U and O as 0, so both are accepted.
const FOOTER_ROW = /^[VUP]E\s*:|^[O0]SN\b|^PD[VU]\b|^TOTAL\s*:|^UPLA[CĆ]ENO|^UKUPNO/

const QUANTITY = /^(\d+\.\d{3})X?$|^(\d+)X$/ // 1.000X, 1.000 or 2X
const AMOUNT = /^(\d+\.\d{2})([A-Z]?)$/ // 3.20, or 3.20E (E is the tax group)
// A lone X (the "times" sign read apart from its quantity), or only symbols.
// Without this, "X 0.95" would not count as a price.
const STRAY = /^X$|^[^A-ZČĆŠŽĐ\d]+$/

// A value together with how sure OCR was about it.
type Read<T> = { value: T; unsure: boolean }

export function readReceipt(rows: OcrRow[]): ReadReceipt {
  const texts = rows.map((row) =>
    row
      .map((piece) => piece.text)
      .join(' ')
      .trim()
      .toUpperCase(),
  )
  const { start, end } = findProductRows(texts)
  const total = findTotal(texts.slice(end))

  return {
    storeId: findStore(texts.slice(0, start)),
    date: findDate(texts),
    total,
    lines: buildLines(rows.slice(start, end), total),
  }
}

// The products are between the last header row and the first footer row.
// Without a header row we cannot tell products from the address, so there
// are no product rows at all (start = end).
function findProductRows(texts: string[]): { start: number; end: number } {
  const firstHeader = texts.findIndex((text) => HEADER_ROW.test(text))
  if (firstHeader === -1) return { start: texts.length, end: texts.length }

  const footer = texts.findIndex((text, i) => i > firstHeader && FOOTER_ROW.test(text))
  const end = footer === -1 ? texts.length : footer
  const lastHeader = texts.slice(0, end).findLastIndex((text) => HEADER_ROW.test(text))
  return { start: lastHeader + 1, end }
}

function findStore(headerTexts: string[]): string | null {
  const header = headerTexts.join(' ')
  return STORE_WORDS.find(([, word]) => header.includes(word))?.[0] ?? null
}

// "11.12.2026.14:36" -> "2026-12-11". Dates that do not exist (32.12.) are
// refused: JavaScript would turn them into another day.
function findDate(texts: string[]): string | null {
  for (const text of texts) {
    const match = /(\d{2})\.(\d{2})\.(\d{4})/.exec(text)
    if (!match) continue
    const iso = `${match[3]}-${match[2]}-${match[1]}`
    const date = new Date(`${iso}T00:00:00Z`)
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)) return iso
  }
  return null
}

// The amount on the TOTAL row. OCR sometimes loses it, so then UKUPNO.
function findTotal(footerTexts: string[]): number | null {
  for (const label of [/^TOTAL\s*:/, /^UKUPNO\s*:/]) {
    for (const text of footerTexts) {
      if (!label.test(text)) continue
      const amount = /\d+\.\d{2}/.exec(tidyNumbers(text))
      if (amount) return Number(amount[0])
    }
  }
  return null
}

// "3 .20E" -> "3.20E" and "3,20" -> "3.20"
function tidyNumbers(text: string): string {
  return text.replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2')
}

// "E20099 CIPS 90G" -> "CIPS 90G": the Store's own product code is dropped
function dropProductCode(name: string): string {
  return name.replace(/^[A-Z]?\d{4,}\s+/i, '')
}

function buildLines(rows: OcrRow[], total: number | null): ReceiptLine[] {
  // The four lists, filled from top to bottom
  const names: Read<string>[] = []
  const quantities: Read<number>[] = []
  const unitPrices: Read<number>[] = []
  const lineTotals: Read<number>[] = []

  for (const row of rows) {
    const nameParts: OcrPiece[] = []

    for (const piece of row) {
      const unsure = piece.confidence < UNSURE_BELOW
      // "1.000 X" -> "1.000X", and one piece can hold two numbers ("0.10 0.10E")
      const parts = tidyNumbers(piece.text.trim().toUpperCase())
        .replace(/(\d)\s+X\b/g, '$1X')
        .replace(/(^|\s)X(?=\d)/g, '$1') // "X0.95" -> "0.95"
        .split(/\s+/)
        .filter((part) => !STRAY.test(part))

      if (parts.every((part) => QUANTITY.test(part) || AMOUNT.test(part))) {
        for (const part of parts) {
          const quantity = QUANTITY.exec(part)
          const amount = AMOUNT.exec(part)
          if (quantity) quantities.push({ value: Number(quantity[1] ?? quantity[2]), unsure })
          // a letter after the amount is the tax group: only line totals have it
          else if (amount?.[2]) lineTotals.push({ value: Number(amount[1]), unsure })
          else if (amount) unitPrices.push({ value: Number(amount[1]), unsure })
        }
      } else if (/[A-ZČĆŠŽĐ]{3}/i.test(piece.text)) {
        nameParts.push(piece)
      }
      // anything else is noise, such as the QR code read as 口
    }

    if (nameParts.length > 0) {
      names.push({
        value: dropProductCode(nameParts.map((piece) => piece.text.trim()).join(' ')),
        unsure: nameParts.some((piece) => piece.confidence < UNSURE_BELOW),
      })
    }
  }

  // Pairing by order only works when a list has exactly one value per name.
  // If OCR missed or added one, we cannot know which, so that list is not used.
  const pick = <T>(list: Read<T>[], i: number) => (list.length === names.length ? list[i] : null)

  // Do all line totals together make the receipt total?
  const sum = lineTotals.reduce((cents, lineTotal) => cents + toCents(lineTotal.value), 0)
  const receiptAddsUp =
    total !== null && lineTotals.length === names.length && sum === toCents(total)

  return names.map((name, i) => {
    const quantity = pick(quantities, i)
    const unitPrice = pick(unitPrices, i)
    const lineTotal = pick(lineTotals, i)

    const sure =
      receiptAddsUp &&
      quantity !== null &&
      unitPrice !== null &&
      lineTotal !== null &&
      !quantity.unsure &&
      !unitPrice.unsure &&
      !lineTotal.unsure &&
      // weighed goods (0.532 kg): the price is per kg, so the User must look
      Number.isInteger(quantity.value) &&
      toCents(quantity.value * unitPrice.value) === toCents(lineTotal.value)

    return {
      name: name.value,
      quantity: quantity?.value ?? null,
      // a worked out price is never "sure", because unitPrice is null above
      unitPrice: unitPrice?.value ?? priceFromTotal(quantity, lineTotal),
      lineTotal: lineTotal?.value ?? null,
      nameUnsure: name.unsure,
      priceUnsure: !sure,
    }
  })
}

// OCR can lose a unit price, for example "X 1,89 1" with a stray 1. Then the
// price of one piece is line total / quantity. Only for whole quantities that
// divide exactly: for 0.532 kg, rounding could give a price one cent wrong.
function priceFromTotal(quantity: Read<number> | null, lineTotal: Read<number> | null): number | null {
  if (!quantity || !lineTotal) return null
  if (!Number.isInteger(quantity.value) || quantity.value === 0) return null
  const cents = toCents(lineTotal.value)
  return cents % quantity.value === 0 ? cents / quantity.value / 100 : null
}

// Money is compared in whole cents, because 0.1 + 0.2 is not exactly 0.3 in
// JavaScript.
function toCents(amount: number): number {
  return Math.round(amount * 100)
}
