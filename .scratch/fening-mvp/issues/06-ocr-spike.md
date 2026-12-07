# 06: OCR spike

**What to build:** A throwaway experiment that answers one question: does Tesseract.js, running in the browser, read real Bosnian supermarket receipts well enough to pre-fill a submission form? The result decides how much the receipt flow (tickets 17 to 19) can rely on OCR.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] 10 real receipts from at least three Stores are photographed (card numbers covered)
- [ ] Each is read with Tesseract.js using Bosnian/Croatian language data
- [ ] For each receipt, record how well Store name, date, product names, quantities, unit prices and line totals were read
- [ ] Reading time on a phone and on a laptop is noted
- [ ] The OCR text of each receipt is saved as a test sample for ticket 18 (no images, no personal data)
- [ ] Findings and a recommendation are written to the wiki
- [ ] The spike code is not merged into the app
