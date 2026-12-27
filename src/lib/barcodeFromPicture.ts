import { BarcodeDetector, setZXingModuleOverrides } from 'barcode-detector/ponyfill'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { validBarcodes } from './validBarcodes'

let ownFile = false

const FORMATS = ['ean_13', 'ean_8', 'upc_a'] as const

export async function readBarcodesFromPictures(pictures: Blob[]): Promise<string[]> {
  if (!ownFile) {
    setZXingModuleOverrides({ locateFile: (path, prefix) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) })
    ownFile = true
  }
  const detector = new BarcodeDetector({ formats: [...FORMATS] })
  for (const picture of pictures) {
    const found = await detector.detect(picture)
    const barcodes = validBarcodes(found.map((barcode) => barcode.rawValue))
    if (barcodes.length > 0) return barcodes
  }
  return []
}
