export type OcrPiece = { text: string; confidence: number }
export type OcrRow = OcrPiece[]

export type ReceiptLine = {
  name: string
  quantity: number | null
  unitPrice: number | null
  lineTotal: number | null
  nameUnsure: boolean
  priceUnsure: boolean
}

export type ReadReceipt = {
  storeId: string | null
  date: string | null
  total: number | null
  lines: ReceiptLine[]
}

const UNSURE_BELOW = 0.8

const STORE_WORDS: [id: string, word: string][] = [
  ['bingo', 'BINGO'],
  ['amko', 'AMKO'],
  ['tropic', 'TROPIC'],
]

const HEADER_ROW = /^(JIB|JB|PIB|IBFM|BF)\s*:|^FISKALNI|\d{2}\.\d{2}\.\d{4}/
const FOOTER_ROW = /^[VUP]E\s*:|^[O0]SN\b|^PD[VU]\b|^TOTAL\s*:|^UPLA[CĆ]ENO|^UKUPNO/

const QUANTITY = /^(\d+\.\d{3})X?$|^(\d+)X$/
const AMOUNT = /^(\d+\.\d{2})([A-Z]?)$/
const STRAY = /^X$|^[^A-ZČĆŠŽĐ\d]+$/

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

function tidyNumbers(text: string): string {
  return text.replace(/(\d)\s*[.,]\s*(\d)/g, '$1.$2')
}

function dropProductCode(name: string): string {
  return name.replace(/^[A-Z]?\d{4,}\s+/i, '')
}

function buildLines(rows: OcrRow[], total: number | null): ReceiptLine[] {
  const names: Read<string>[] = []
  const quantities: Read<number>[] = []
  const unitPrices: Read<number>[] = []
  const lineTotals: Read<number>[] = []

  for (const row of rows) {
    const nameParts: OcrPiece[] = []

    for (const piece of row) {
      const unsure = piece.confidence < UNSURE_BELOW
      const parts = tidyNumbers(piece.text.trim().toUpperCase())
        .replace(/(\d)\s+X\b/g, '$1X')
        .replace(/(^|\s)X(?=\d)/g, '$1')
        .split(/\s+/)
        .filter((part) => !STRAY.test(part))

      if (parts.every((part) => QUANTITY.test(part) || AMOUNT.test(part))) {
        for (const part of parts) {
          const quantity = QUANTITY.exec(part)
          const amount = AMOUNT.exec(part)
          if (quantity) quantities.push({ value: Number(quantity[1] ?? quantity[2]), unsure })
          else if (amount?.[2]) lineTotals.push({ value: Number(amount[1]), unsure })
          else if (amount) unitPrices.push({ value: Number(amount[1]), unsure })
        }
      } else if (/[A-ZČĆŠŽĐ]{3}/i.test(piece.text)) {
        nameParts.push(piece)
      }
    }

    if (nameParts.length > 0) {
      names.push({
        value: dropProductCode(nameParts.map((piece) => piece.text.trim()).join(' ')),
        unsure: nameParts.some((piece) => piece.confidence < UNSURE_BELOW),
      })
    }
  }

  const pick = <T>(list: Read<T>[], i: number) => (list.length === names.length ? list[i] : null)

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
      Number.isInteger(quantity.value) &&
      toCents(quantity.value * unitPrice.value) === toCents(lineTotal.value)

    return {
      name: name.value,
      quantity: quantity?.value ?? null,
      unitPrice: unitPrice?.value ?? priceFromTotal(quantity, lineTotal),
      lineTotal: lineTotal?.value ?? null,
      nameUnsure: name.unsure,
      priceUnsure: !sure,
    }
  })
}

function priceFromTotal(quantity: Read<number> | null, lineTotal: Read<number> | null): number | null {
  if (!quantity || !lineTotal) return null
  if (!Number.isInteger(quantity.value) || quantity.value === 0) return null
  const cents = toCents(lineTotal.value)
  return cents % quantity.value === 0 ? cents / quantity.value / 100 : null
}

function toCents(amount: number): number {
  return Math.round(amount * 100)
}
