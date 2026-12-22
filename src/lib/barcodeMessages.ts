// What an Admin reads when saving a product's barcode fails. Kept apart from
// the code that talks to Supabase, so it can be tested (see barcodeMessages.test.ts).

export function saveBarcodeError(error: { code?: string; message: string }): string {
  // 23505: the unique index (two products never share a barcode)
  if (error.code === '23505') return 'Another product already has this barcode.'
  // 23514: the digits-only rule of the database
  if (error.code === '23514') return 'This is not a valid barcode.'
  // 42501: not allowed
  if (error.code === '42501') return 'Only Admins can set a barcode. Are you logged in as an Admin?'
  return error.message || 'Couldn’t save the barcode. Try again.'
}
