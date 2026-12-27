import type { OcrRow } from './receiptReader'

export type OcrStep = 'loading' | 'reading'

export type OcrMessage =
  | { type: 'step'; step: OcrStep }
  | { type: 'done'; rows: OcrRow[] }
  | { type: 'failed'; reason: string }

export function readPhotoText(photo: Blob, onStep: (step: OcrStep) => void, signal: AbortSignal): Promise<OcrRow[]> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Reading was stopped.', 'AbortError'))
      return
    }
    const worker = new Worker(new URL('./receiptOcr.worker.ts', import.meta.url), { type: 'module' })

    const finish = () => {
      worker.terminate()
      signal.removeEventListener('abort', onAbort)
    }
    const onAbort = () => {
      finish()
      reject(new DOMException('Reading was stopped.', 'AbortError'))
    }
    signal.addEventListener('abort', onAbort)

    worker.onmessage = (event: MessageEvent<OcrMessage>) => {
      const message = event.data
      if (message.type === 'step') {
        onStep(message.step)
        return
      }
      finish()
      if (message.type === 'done') resolve(message.rows)
      else reject(new Error(message.reason))
    }
    worker.onerror = () => {
      finish()
      reject(new Error('The reader could not start.'))
    }

    worker.postMessage(photo)
  })
}
