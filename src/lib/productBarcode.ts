import { saveBarcodeError } from './barcodeMessages'
import { supabase } from './supabase'
import { translate, type Language } from './translate.ts'

export async function setProductBarcode(
  productId: number,
  barcode: string | null,
  language: Language = 'en',
): Promise<void> {
  const clean = barcode === null ? null : barcode.replace(/[\s-]/g, '')
  const { data, error } = await supabase.from('products').update({ barcode: clean }).eq('id', productId).select('id')
  if (error) throw new Error(saveBarcodeError(error, language))
  if (!data || data.length === 0) throw new Error(translate(language, 'barcodes.notSaved'))
}
