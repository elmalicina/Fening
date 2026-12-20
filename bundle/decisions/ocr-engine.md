---
type: Decision
title: OCR engine is PaddleOCR in the browser
description: ppu-paddle-ocr with the v6 small model replaces Tesseract.js; the spike accepts 2 receipts.
source: ["team decision, 2026-12-12", "ticket 06 results, 2026-12-12", "ticket 17, 2026-12-20", "src/lib/receiptOcr.worker.ts"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [ocr, stack, receipts, decision]
---
# OCR engine

- Receipts are read with **PaddleOCR in the browser**, through the `ppu-paddle-ocr` library (web build, on ONNX Runtime Web) with the **PP-OCRv6 small** model. It replaces Tesseract.js.
- **Slow reading on a phone is accepted.** OCR only helps the user fill in the form; the user confirms or corrects every value, and an Admin approves each price. On an iPhone 17 (Safari, plain http, one core) v6 small took 106.6 s at 2000 px and 83.6 s at 1500 px. v6 tiny took 26.3 s but read the date wrong, so v6 small stays. Photos are shrunk to 1500 px.
- **No Python in the app.** OCR runs in JavaScript in the browser: the same PaddleOCR models, run by ONNX Runtime Web. `spikes/paddleOCR.py` was only the first test, and `spikes/ocr-paddle/serve.py` only serves the test page to a phone; neither reads receipts for the app.
- The ticket 06 spike accepts **2 receipts** (Bingo, Konzum) instead of 3 from Amko and Bingo, because no more receipts were available. Amko is untested.

- **In the app since ticket 17:** OCR runs in a Web Worker, so the page stays usable. The engine (ONNX Runtime Web, wasm) is served by Fening itself; the model files come from Hugging Face at one fixed version and are kept in the browser's cache. The first use downloads up to 46 MB.
- **The graphics chip (WebGPU) is not used:** it fails with these models.

**Why:** on the same Bingo receipt Tesseract.js lost the total and needed a tight crop; PaddleOCR read the total and every price without cropping. See [the findings](../project/ocr-spike-findings.md).

**Rejected:** a local Python PaddleOCR server (adds Python and a server, phones only on the same Wi-Fi); the official `@paddleocr/paddleocr-js` SDK (no ready Latin model); staying with Tesseract.js.

**Risks:** one community maintainer (MIT licence); the first use needs Hugging Face to be reachable. Not tested: https with several processor cores (a try on 2026-12-20 did not finish). Reading never sends the image anywhere; it is uploaded only when the User presses "Send" ([receipt submissions](receipt-submissions.md)).
