# 06: OCR spike

**What to build:** A throwaway experiment that answers one question: which OCR engine, running in the browser, reads real Bosnian supermarket receipts well enough to pre-fill a submission form? Tesseract.js was tried first and read too poorly; PaddleOCR (`ppu-paddle-ocr`, PP-OCRv6 small) was chosen. The result decides how much the receipt flow (tickets 17 to 19) can rely on OCR.

**Blocked by:** None (can start immediately)

**Status:** done (waiting for the pull request)

- [x] Real receipts are photographed (card numbers covered). Reduced from 10 receipts from three Stores, then from 3 Amko and Bingo receipts, to 2 receipts (Bingo, Konzum) by team decision because more were not available; Amko and other Stores are untested
- [x] Each is read in the browser: Tesseract.js (Bosnian/Croatian data) first, then PaddleOCR, which was chosen
- [x] For each receipt, record how well Store name, date, product names, quantities, unit prices and line totals were read
- [x] Reading time on a phone and on a laptop is noted (laptop: 5.8 s and 3.3 s; iPhone 17 Safari: 106.6 s at 2000 px, 83.6 s at 1500 px; slow reading accepted by team decision, see `bundle/decisions/ocr-engine.md`)
- [x] The OCR text of each receipt is saved as a test sample for ticket 18 (no images, no personal data)
- [x] Findings and a recommendation are written to the wiki (`bundle/project/ocr-spike-findings.md`, `bundle/decisions/ocr-engine.md`)
- [x] The spike code is not merged into the app (`spikes/` only)
