---
type: Reference
title: OCR spike findings (ticket 06)
description: How Tesseract.js and PaddleOCR read real receipts, why PaddleOCR was chosen, and what ticket 18 must handle.
source: ["ticket 06 pilot run by the user, 2026-12-11", "PaddleOCR browser test by the user, 2026-12-12", "spikes/ocr/index.html", "spikes/ocr-paddle/index.html", "spikes/paddleOCR.py", "docs/ocr-samples/"]
verified: 2026-12-12
timestamp: 2026-12-12
tags: [ocr, receipts, paddleocr, tesseract, spike]
---
# OCR spike findings

**Status:** 2 receipts tested (Bingo, Konzum), laptop only. The team accepted 2 receipts instead of 3 ([decision](../decisions/ocr-engine.md)). Amko and phone reading time are not tested yet. The test pages (`spikes/ocr/`, `spikes/ocr-paddle/`) and `spikes/paddleOCR.py` are not part of the app.

## Engines tried
- **Tesseract.js** (Bosnian data, cropped photo, resize to 1200 px, adaptive black and white): lost the receipt total and needed a tight crop to read the header. Sample: `docs/ocr-samples/bingo-01.txt`.
- **PaddleOCR, Python** (`spikes/paddleOCR.py`): read well; not usable in the app because a browser cannot run Python.
- **PaddleOCR in the browser** (ppu-paddle-ocr, model v6 small): **chosen.** v6 small read best of the models the user tried (Latin v5 is the other option on the test page). No crop or clean-up needed, only rotation and shrinking to 2000 px.

## PaddleOCR v6 small results

| Part | Bingo (5.8 s) | Konzum (3.3 s) |
|---|---|---|
| Store name | Partly ("BINGO" read, branch garbled) | Bad (header line lost) |
| Date and time | Good | Good |
| Product names | Good, 3 of 3 (one product code wrong) | Good, 4 of 4 |
| Quantities | Good, 3 of 3 | Good, 4 of 4 |
| Unit prices, line totals | All values read, some on the wrong line | Same |
| Receipt total | Good (`TOTAL: 5.85`) | Good (`UKUPNO: 7.05`), `TOTAL` line empty |

Same receipt, Tesseract.js: total lost, 2 of 3 quantities. Samples: `bingo-01-paddle.txt`, `konzum-01-paddle.txt` in `docs/ocr-samples/`.

## What ticket 18 must handle
- Prices land on a neighbouring line: match numbers to products by position and check quantity × unit price = line total.
- Line totals add up to the receipt total on both receipts (5,85 and 7,05): use this as a completeness check.
- V read as U (`PDU`, `POURAT`, `URECICA`): correct known receipt words.
- Č and Ć come out as C: ignore these marks when matching names.
- Numbers use `,` or `.` and sometimes a space (`3 .20E`); the `E` after a line total is the tax group.
- The QR code gives junk lines in non-Latin script (`口`, `回`): drop them.

## For ticket 17
The Store is chosen by the user; OCR only suggests it. A crop step is optional, not required.
