# 18: Product suggestions for receipt lines

**What to build:** For each receipt line, such as "MLIJ.DUK.2,8%1L", the User sees the 3 to 5 most likely Products to choose from, instead of searching by hand. The receipt text is split into lines with quantity, unit price and line total; values that cannot be read clearly are flagged, never guessed.

**Blocked by:** 17 (Receipt-assisted submission)

**Status:** ready-for-agent

- [ ] A pure receipt reading module turns OCR text into lines (name, quantity, unit price, line total, uncertainty flags) and ranks Product suggestions per line
- [ ] It reuses the scraper's name normalisation and similarity logic
- [ ] Comma decimals and common receipt layouts from the spike are handled
- [ ] `node:test` uses the OCR samples from ticket 06 as fixtures
- [ ] The User can still search manually or choose "new Product"
- [ ] Manual test checklist included in the pull request
