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

export type PickedProduct = {
  id: number
  name: string
  details: string
  onlineStores: string[]
}

export type NewProductDraft = {
  category: string
  brand: string
  name: string
  size: string
  unit: string
  barcode: string
}

export type LineDraft = {
  key: number
  receiptName: string | null
  nameUnsure: boolean
  ticked: boolean
  price: string
  priceUnsure: boolean
  kind: 'existing' | 'new'
  product: PickedProduct | null
  newProduct: NewProductDraft
  brandUnsure: boolean
}

export type LineErrors = Partial<Record<'price' | 'product' | keyof NewProductDraft, string>>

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

export const MAX_RECEIPT_LINES = 100

let lastKey = 0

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

export function withoutUnusedOcrLines(lines: LineDraft[]): LineDraft[] {
  return lines.filter((line) => line.ticked || line.receiptName === null)
}

export function addReadReceipt(
  form: { storeId: string; date: string; lines: LineDraft[] },
  receipt: ReadReceipt,
): { storeId: string; date: string; lines: LineDraft[] } {
  const found = receipt.lines.map((line) => ({
    ...emptyLine(),
    receiptName: line.name,
    nameUnsure: line.nameUnsure,
    ticked: false,
    price: line.unitPrice === null ? '' : line.unitPrice.toFixed(2).replace('.', ','),
    priceUnsure: line.priceUnsure,
  }))
  return {
    storeId: form.storeId || (receipt.storeId ?? ''),
    date: form.date || (receipt.date ?? ''),
    lines: [...withoutUnusedOcrLines(form.lines), ...found],
  }
}

export function isCovered(line: LineDraft, storeId: string): boolean {
  return line.kind === 'existing' && line.product !== null && line.product.onlineStores.includes(storeId)
}

export function linesToSend(lines: LineDraft[], storeId: string): LineDraft[] {
  return lines.filter((line) => line.ticked && !isCovered(line, storeId))
}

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
      note('product', translate(language, 'receiptForm.duplicateProduct'))
    } else {
      usedProducts.add(line.product.id)
    }

    if (Object.keys(errors).length > 0) problems[line.key] = errors
  }
  return problems
}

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
    new_barcode: product.barcode.trim() ? product.barcode.replace(/[\s-]/g, '') : null,
  }
}
