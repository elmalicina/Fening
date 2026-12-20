// Ticket 17: the background thread that runs PaddleOCR. Only receiptOcr.ts
// uses it: it sends one photo and gets back the steps and the result.
import { env } from 'onnxruntime-web'
import engineUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { PaddleOcrService } from 'ppu-paddle-ocr/web'
import type { OcrMessage } from './receiptOcr'

// The OCR engine (about 15 MB) comes from our own site. Without this line the
// library would load it from a public server (jsDelivr).
env.wasm.wasmPaths = { wasm: engineUrl }

// The PP-OCRv6 small model (about 31 MB), from Hugging Face. The long code is
// one exact version of the files, so they cannot change without us knowing.
const MODEL_FILES =
  'https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730'
// Change this name when the version above changes, so old files are not reused.
const CACHE_NAME = 'fening-ocr-v6-small-1'

const send = (message: OcrMessage) => self.postMessage(message)

// Gets a model file, from the browser's own storage if it is already there.
// Hugging Face tells browsers not to keep the files, so we keep them ourselves.
async function loadFile(path: string): Promise<ArrayBuffer> {
  const url = `${MODEL_FILES}/${path}`
  // The storage can be missing (no https) or refuse (private window, disk
  // full). Then reading still works, only with a new download each time.
  const cache = await openCache()
  const saved = await cache?.match(url)
  if (saved) return saved.arrayBuffer()

  const response = await fetch(url, { referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error(`Download failed (${response.status}).`)
  await cache?.put(url, response.clone()).catch(() => {})
  return response.arrayBuffer()
}

async function openCache(): Promise<Cache | null> {
  try {
    return await caches.open(CACHE_NAME)
  } catch {
    return null
  }
}

async function read(photo: Blob): Promise<void> {
  send({ type: 'step', step: 'loading' })
  const [detection, recognition, charactersDictionary] = await Promise.all([
    loadFile('detection/ort/PP-OCRv6_small_det.ort'), // finds where the text is
    loadFile('recognition/ort/PP-OCRv6_small_rec.ort'), // reads it
    loadFile('recognition/ppocrv6_dict.txt'), // the characters it knows
  ])
  const service = new PaddleOcrService({
    model: { detection, recognition, charactersDictionary },
    session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
    // Keep text the model is unsure about: readReceipt() marks it for the User
    // (the empty list is replaced by the characters file above)
    recognition: { minimumConfidence: 0, charactersDictionary: [] },
  })
  await service.initialize()

  send({ type: 'step', step: 'reading' })
  const bitmap = await createImageBitmap(photo)
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  const result = await service.recognize(canvas)

  send({
    type: 'done',
    rows: result.lines.map((line) => line.map(({ text, confidence }) => ({ text, confidence }))),
  })
}

self.onmessage = (event: MessageEvent<Blob>) => {
  read(event.data).catch((error: unknown) => {
    send({ type: 'failed', reason: error instanceof Error ? error.message : 'Reading failed.' })
  })
}
