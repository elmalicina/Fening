---
type: Decision
title: OCR engine is PaddleOCR in the browser
description: ppu-paddle-ocr with the v6 small model replaces Tesseract.js; the spike accepts 2 receipts.
source: ["team decision, 2026-12-12", "ticket 06 results, 2026-12-12"]
verified: 2026-12-12
timestamp: 2026-12-12
tags: [ocr, stack, receipts, decision]
---
# OCR engine

- Receipts are read with **PaddleOCR in the browser**, through the `ppu-paddle-ocr` library (web build, on ONNX Runtime Web) with the **PP-OCRv6 small** model. It replaces Tesseract.js.
- **Slow reading on a phone is accepted.** OCR only helps the user fill in the form; the user confirms or corrects every value, and an Admin approves each price. On an iPhone 17 (Safari, plain http, one core) v6 small took 106.6 s at 2000 px and 83.6 s at 1500 px. v6 tiny took 26.3 s but read the date wrong, so v6 small stays. Photos are shrunk to 1500 px.
- **No Python in the app.** OCR runs in JavaScript in the browser: the same PaddleOCR models, run by ONNX Runtime Web. `spikes/paddleOCR.py` was only the first test, and `spikes/ocr-paddle/serve.py` only serves the test page to a phone; neither reads receipts for the app.
- The ticket 06 spike accepts **2 receipts** (Bingo, Konzum) instead of 3 from Amko and Bingo, because no more receipts were available. Amko is untested.

**Why:** on the same Bingo receipt Tesseract.js lost the total and needed a tight crop; PaddleOCR read the total and every price without cropping. See [the findings](../project/ocr-spike-findings.md).

**Rejected:** a local Python PaddleOCR server (adds Python and a server, phones only on the same Wi-Fi); the official `@paddleocr/paddleocr-js` SDK (no ready Latin model); staying with Tesseract.js.

**Risks:** one community maintainer (MIT licence); about 30 MB of model files on first use, downloaded from Hugging Face and then cached. Not tested: https, which would let the phone use several cores and the graphics chip. Receipt images still never leave the device.
