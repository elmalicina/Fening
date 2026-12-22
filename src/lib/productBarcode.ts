// An Admin types, changes or removes the barcode of a Product. Used by the
// "Barcodes" tab in the Admin area. The checks are in validation.ts
// (validateBarcode) and in the database (a format rule and a unique index).
import { saveBarcodeError } from './barcodeMessages'
import { supabase } from './supabase'

// barcode = digits as typed (spaces and dashes are removed); null removes the barcode.
// Throws an Error with a message for the Admin.
export async function setProductBarcode(productId: number, barcode: string | null): Promise<void> {
  const clean = barcode === null ? null : barcode.replace(/[\s-]/g, '')
  const { data, error } = await supabase.from('products').update({ barcode: clean }).eq('id', productId).select('id')
  if (error) throw new Error(saveBarcodeError(error))
  // Row Level Security does not give an error when it refuses: it changes 0 rows
  if (!data || data.length === 0) throw new Error('The barcode was not saved. Are you logged in as an Admin?')
}
