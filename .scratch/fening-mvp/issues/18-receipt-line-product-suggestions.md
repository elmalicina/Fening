# 18: Product suggestions for receipt lines

**What to build:** For each receipt line, such as "MLIJ.DUK.2,8%1L", the User sees the 3 to 5 most likely Products to choose from, instead of searching by hand. Splitting the receipt text into lines is already done in ticket 17 (`src/lib/receiptReader.ts`); only the suggestions are left.

**Blocked by:** 17 (Receipt-assisted submission)

**Status:** ready-for-agent

- [x] A pure receipt reading module turns OCR text into lines (name, quantity, unit price, line total, uncertainty flags) (done in ticket 17)
- [ ] A pure module ranks Product suggestions per line
- [ ] It reuses the scraper's name normalisation and similarity logic
- [x] Comma decimals and common receipt layouts from the spike are handled (done in ticket 17)
- [ ] `node:test` uses the OCR samples from ticket 06 as fixtures (done for reading lines, still to do for suggestions)
- [ ] The User can still search manually or choose "new Product"
- [ ] Manual test checklist included in the pull request
