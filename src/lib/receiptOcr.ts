// Ticket 17: reads the text on a receipt photo with PaddleOCR, in the browser.
// The photo never leaves the device for this (bundle/decisions/ocr-engine.md).
//
// Reading can take a minute or more on a phone. Done on the page itself, it
// would freeze everything, so it runs in a Web Worker: a second thread that
// works in the background while the User keeps typing. This file starts the
// worker and talks to it; the reading is in receiptOcr.worker.ts.
import type { OcrRow } from './receiptReader'

// loading: getting the OCR model (a download the first time); reading: busy
// with the photo
export type OcrStep = 'loading' | 'reading'

// The messages the worker sends back
export type OcrMessage =
  | { type: 'step'; step: OcrStep }
  | { type: 'done'; rows: OcrRow[] }
  | { type: 'failed'; reason: string }

// Returns the rows of text, ready for readReceipt() in receiptReader.ts.
// onStep tells the page what is happening. Aborting the signal stops the
// reading (for example when the User leaves the page or picks another photo).
export function readPhotoText(photo: Blob, onStep: (step: OcrStep) => void, signal: AbortSignal): Promise<OcrRow[]> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Reading was stopped.', 'AbortError'))
      return
    }
    // This way of writing it lets Vite find the worker file and build it
    const worker = new Worker(new URL('./receiptOcr.worker.ts', import.meta.url), { type: 'module' })

    // Always stop the worker at the end: it uses a lot of memory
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
    // The worker could not even start
    worker.onerror = () => {
      finish()
      reject(new Error('The reader could not start.'))
    }

    worker.postMessage(photo)
  })
}
