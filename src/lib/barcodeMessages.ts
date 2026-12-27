import { translate, type Language } from './translate.ts'

export function saveBarcodeError(error: { code?: string; message: string }, language: Language = 'en'): string {
  if (error.code === '23505') return translate(language, 'barcode.taken')
  if (error.code === '23514') return translate(language, 'barcode.invalid')
  if (error.code === '42501') return translate(language, 'barcode.notAdmin')
  return error.message || translate(language, 'barcode.saveFailed')
}
