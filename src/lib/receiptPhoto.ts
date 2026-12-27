import { fitWithin } from './photoSize'
import { translate, type Language } from './translate.ts'

export const MAX_PHOTO_SIDE = 1500
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024

export async function shrinkPhoto(file: Blob, language: Language = 'en'): Promise<Blob> {
  let bitmap: ImageBitmap
  try {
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
  context.fillStyle = 'white'
  context.fillRect(0, 0, size.width, size.height)
  context.drawImage(bitmap, 0, 0, size.width, size.height)
  bitmap.close()

  for (const quality of [0.9, 0.7, 0.5]) {
    const photo = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (photo && photo.size <= MAX_PHOTO_BYTES) return photo
  }
  throw new Error(translate(language, 'photo.tooLarge'))
}
