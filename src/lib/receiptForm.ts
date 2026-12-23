// Ticket 17: the rules of the receipt page (src/pages/SubmitReceipt.tsx).
// Only plain functions, so they are easy to test (receiptForm.test.ts).
import type { ReadReceipt } from './receiptReader.ts'
import { translate, type Language } from './translate.ts'
import {
  parsePrice,
  parseSize,
  validateBarcode,
  validateBrand,
  validateCategory,
  validateProductName,
  validateSize,
  validateSubmittedPrice,
  validateUnit,
} from './validation.ts'

// An existing Product the User picked for a line
export type PickedProduct = {
  id: number
  name: string
  details: string // brand · size
  onlineStores: string[] // Stores that already have a scraped price for it
}

// What the User types for a Product that is not in Fening yet
export type NewProductDraft = {
  category: string
  brand: string
  name: string
  size: string
  unit: string
  barcode: string
}

// One line of the receipt while the User is working on it. Text fields keep
// exactly what was typed; they become numbers only when the form is sent.
export type LineDraft = {
  key: number // tells React which line is which
  receiptName: string | null // the name OCR read; null = added by hand
  nameUnsure: boolean
  ticked: boolean // only ticked lines are checked and sent
  price: string
  priceUnsure: boolean
  kind: 'existing' | 'new'
  product: PickedProduct | null // for 'existing'
  newProduct: NewProductDraft // for 'new'
  brandUnsure: boolean // the brand was filled in for the User, who has not changed it
}

export type LineErrors = Partial<Record<'price' | 'product' | keyof NewProductDraft, string>>

// One line the way submit_receipt() in the database expects it
// (supabase/migrations/20261220152737_receipt_submissions.sql).
// receipt_line is the name OCR read (ticket 19): when an Admin approves the
// line, Fening remembers it for this Store. null for a line typed by hand.
export type ReceiptItem =
  | { price: number; product_id: number; receipt_line: string | null }
  | {
      price: number
      receipt_line: string | null
      new_category: string
      new_brand: string
      new_name: string
      new_size: number
      new_unit: string
      new_barcode: string | null
    }

// The same limit as submit_receipt() in the database
export const MAX_RECEIPT_LINES = 100

let lastKey = 0

// A line the User adds by hand is ticked: they clearly want to send it.
export function emptyLine(): LineDraft {
  return {
    key: ++lastKey,
    receiptName: null,
    nameUnsure: false,
    ticked: true,
    price: '',
    priceUnsure: false,
    kind: 'existing',
    product: null,
    newProduct: { category: '', brand: '', name: '', size: '', unit: '', barcode: '' },
    brandUnsure: false,
  }
}

// Lines OCR found that the User has not ticked, so has not worked on either.
// They are removed when another photo is chosen or the photo is read again.
export function withoutUnusedOcrLines(lines: LineDraft[]): LineDraft[] {
  return lines.filter((line) => line.ticked || line.receiptName === null)
}

// Adds what OCR found to the form. It never changes something the User
// already chose or typed: it fills an empty Store or date and adds new lines.
export function addReadReceipt(
  form: { storeId: string; date: string; lines: LineDraft[] },
  receipt: ReadReceipt,
): { storeId: string; date: string; lines: LineDraft[] } {
  const found = receipt.lines.map((line) => ({
    ...emptyLine(),
    receiptName: line.name,
    nameUnsure: line.nameUnsure,
    ticked: false,
    // written with a comma, the way people type a price here
    price: line.unitPrice === null ? '' : line.unitPrice.toFixed(2).replace('.', ','),
    priceUnsure: line.priceUnsure,
  }))
  return {
    storeId: form.storeId || (receipt.storeId ?? ''),
    date: form.date || (receipt.date ?? ''),
    lines: [...withoutUnusedOcrLines(form.lines), ...found],
  }
}

// A scraped price wins: this Store already has one for the chosen Product,
// so the line cannot be sent.
export function isCovered(line: LineDraft, storeId: string): boolean {
  return line.kind === 'existing' && line.product !== null && line.product.onlineStores.includes(storeId)
}

// The lines that "Send" sends
export function linesToSend(lines: LineDraft[], storeId: string): LineDraft[] {
  return lines.filter((line) => line.ticked && !isCovered(line, storeId))
}

// What is wrong with each line, by line key. Lines without a problem are left
// out, so an empty result means everything can be sent.
export function validateLines(lines: LineDraft[], language: Language = 'en'): Record<number, LineErrors> {
  const problems: Record<number, LineErrors> = {}
  const usedProducts = new Set<number>()

  for (const line of lines) {
    const errors: LineErrors = {}
    const note = (field: keyof LineErrors, problem: string | null) => {
      if (problem) errors[field] = problem
    }
    note('price', validateSubmittedPrice(line.price, language))

    if (line.kind === 'new') {
      const product = line.newProduct
      note('category', validateCategory(product.category, language))
      note('brand', validateBrand(product.brand, language))
      note('name', validateProductName(product.name, language))
      note('size', validateSize(product.size, language))
      note('unit', validateUnit(product.unit, language))
      note('barcode', validateBarcode(product.barcode, language))
    } else if (!line.product) {
      note('product', translate(language, 'receiptForm.chooseProduct'))
    } else if (usedProducts.has(line.product.id)) {
      // only one price per Store, Product and day can be approved
      note('product', translate(language, 'receiptForm.duplicateProduct'))
    } else {
      usedProducts.add(line.product.id)
    }

    if (Object.keys(errors).length > 0) problems[line.key] = errors
  }
  return problems
}

// Turns a checked line into the numbers and names the database expects.
// Call validateLines first: the "!" below relies on it.
export function toReceiptItem(line: LineDraft): ReceiptItem {
  const price = parsePrice(line.price)!
  const receipt_line = line.receiptName
  if (line.kind === 'existing') return { price, product_id: line.product!.id, receipt_line }
  const product = line.newProduct
  return {
    price,
    receipt_line,
    new_category: product.category,
    new_brand: product.brand.trim(),
    new_name: product.name.trim(),
    new_size: parseSize(product.size)!,
    new_unit: product.unit,
    // optional; spaces and dashes are removed, like in the new-product form
    new_barcode: product.barcode.trim() ? product.barcode.replace(/[\s-]/g, '') : null,
  }
}
