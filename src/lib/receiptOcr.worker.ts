import { env } from 'onnxruntime-web'
import engineUrl from 'onnxruntime-web/ort-wasm-simd-threaded.wasm?url'
import { PaddleOcrService } from 'ppu-paddle-ocr/web'
import type { OcrMessage } from './receiptOcr'

env.wasm.wasmPaths = { wasm: engineUrl }

const MODEL_FILES =
  'https://huggingface.co/snowfluke/ppu-paddle-ocr-models/resolve/b703cc4d45acb2fd6efa0f1de1abc2c6d2938730'
const CACHE_NAME = 'fening-ocr-v6-small-1'

const send = (message: OcrMessage) => self.postMessage(message)

async function loadFile(path: string): Promise<ArrayBuffer> {
  const url = `${MODEL_FILES}/${path}`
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
    loadFile('detection/ort/PP-OCRv6_small_det.ort'),
    loadFile('recognition/ort/PP-OCRv6_small_rec.ort'),
    loadFile('recognition/ppocrv6_dict.txt'),
  ])
  const service = new PaddleOcrService({
    model: { detection, recognition, charactersDictionary },
    session: { executionProviders: ['wasm'], graphOptimizationLevel: 'all' },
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
