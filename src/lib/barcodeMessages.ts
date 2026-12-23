// What an Admin reads when saving a product's barcode fails. Kept apart from
// the code that talks to Supabase, so it can be tested (see barcodeMessages.test.ts).
import { translate, type Language } from './translate.ts'

export function saveBarcodeError(error: { code?: string; message: string }, language: Language = 'en'): string {
  // 23505: the unique index (two products never share a barcode)
  if (error.code === '23505') return translate(language, 'barcode.taken')
  // 23514: the digits-only rule of the database
  if (error.code === '23514') return translate(language, 'barcode.invalid')
  // 42501: not allowed
  if (error.code === '42501') return translate(language, 'barcode.notAdmin')
  return error.message || translate(language, 'barcode.saveFailed')
}
