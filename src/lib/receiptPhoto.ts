// Ticket 17: makes a receipt photo smaller, in the browser, before it is read
// by OCR and before it is uploaded.
//
// Drawing the photo again also drops its hidden information (EXIF), such as
// the place where it was taken. So that never leaves the phone.
import { fitWithin } from './photoSize'
import { translate, type Language } from './translate.ts'

// Longest side in pixels (bundle/decisions/ocr-engine.md).
export const MAX_PHOTO_SIDE = 1500
// The same limit as the "receipts" bucket
// (supabase/migrations/20261220152737_receipt_submissions.sql).
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024

// Returns a smaller JPEG copy of the photo. The original file is not changed.
// Throws an Error with a message for the User when the file cannot be used.
export async function shrinkPhoto(file: Blob, language: Language = 'en'): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
    // from-image: phones save some photos sideways with a note on how to turn
    // them; this turns the photo the right way up.
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    throw new Error(translate(language, 'photo.notPhoto'))
  }

  const size = fitWithin(bitmap.width, bitmap.height, MAX_PHOTO_SIDE)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error(translate(language, 'photo.noCanvas'))
  context.fillStyle = 'white' // JPEG has no transparency: it would become black
  context.fillRect(0, 0, size.width, size.height)
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close() // frees the memory of the big photo

  // Normally the first quality is enough; a very detailed photo gets a lower one.
  for (const quality of [0.9, 0.7, 0.5]) {
    const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (photo && photo.size <= MAX_PHOTO_BYTES) return photo
  }
  throw new Error(translate(language, 'photo.tooLarge'))
}
