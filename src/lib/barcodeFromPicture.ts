// Scan page: reads the barcode in a picture. The reader looks at the stripes
// themselves, not at the number under them, so it works even when the digits
// are small, blurred or cut off. The picture never leaves the device.
//
// barcode-detector gives the browser's standard BarcodeDetector everywhere (the
// built-in one only exists in Chrome on Android). Under it, zxing-wasm does the
// reading, in a small WebAssembly file (about 1 MB).
import { BarcodeDetector, setZXingModuleOverrides } from 'barcode-detector/ponyfill'
// By default the library downloads that file from a public server (jsDelivr).
// This line makes it a file of our own site, as for the OCR engine.
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'
import { validBarcodes } from './validBarcodes'

let ownFile = false // the setting is made once

// Shop products carry EAN-13, EAN-8 or UPC-A barcodes.
const FORMATS = ['ean_13', 'ean_8', 'upc_a'] as const

// The real barcodes in the first of these pictures that has any, or [].
// Several pictures are given when the same photo is also tried in a smaller
// size (a very big photo can hide thin stripes).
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
