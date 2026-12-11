---
type: Reference
title: OCR spike findings (ticket 06, pilot)
description: What Tesseract.js read correctly on a first Bingo receipt, the settings that worked best, and what is still unknown.
source: ["ticket 06 pilot run by the user, 2026-12-11", "spikes/ocr/index.html", "docs/ocr-samples/bingo-01.txt"]
verified: 2026-12-11
timestamp: 2026-12-11
tags: [ocr, receipts, tesseract, spike]
---
# OCR spike findings (pilot)

**Status:** pilot with 1 receipt (Bingo, one photo), laptop only. Ticket 06 is not finished: it needs at least 3 receipts from Amko and Bingo and a phone timing. The test page is `spikes/ocr/index.html` and is not part of the app. The sample text is `docs/ocr-samples/bingo-01.txt`.

## Best settings so far
Tesseract.js v5, Bosnian language data, layout mode not set. The photo was cleaned up in three steps:
1. Crop tightly to the receipt, **below** the `=====` rule at the very top. With that strip included, the first lines (store name, date) were lost.
2. Resize to 1200 px wide.
3. Adaptive black and white (the cut-off is worked out for each small area).

Reading time on a laptop: 5.7 s for the first run without clean-up. The time of the best run was not recorded. Phone not measured.

## Result of the best run

| Part | Result | Note |
|---|---|---|
| Store name | Good | "BINGO" and the branch "Hipermarket Grand" read; the rest of line 1 garbled |
| Date | Good | 11.12.2026. 14:36, exact |
| Product names | Good | 3 of 3; one wrong digit in a product code, one letter off in a name |
| Quantities | Partly | 2 of 3; `1,000x` read as `{,000x` |
| Unit prices | Good | 3 of 3 |
| Line totals | Good | Values right, but two came with a space (`1, 10E`) |
| Receipt total | Bad | The large TOTAL line was lost |

## Observations (one receipt, not proof)
- Cropping mattered most. Resize and adaptive black and white helped once the receipt was cropped. Layout modes 4 and 6 were not needed.
- Errors cluster in the large TOTAL font and the small totals block, which the app does not need.
- The total can be rebuilt by adding the line totals (3,20 + 1,10 + 1,55 = 5,85). Quantity times unit price should equal the line total, so lines that fail can be flagged.
- Photos taken without a crop also produced noise lines from the QR code.

## Recommendations for later tickets
- Ticket 17: a crop step where the user draws a box, with resize to 1200 px and adaptive black and white as defaults; the user can always correct values or type everything by hand; the Store is chosen by the user, OCR is only a suggestion.
- Ticket 18: remove spaces after the decimal comma before reading numbers, accept `{` or `|` for the digit 1 in quantities, flag lines that fail the arithmetic check, derive the total from the lines, and ignore lines that do not look like text.

## Not yet known
Other stores (Amko), more Bingo receipts and photos, phone speed and browser support, poor lighting, and other engines (PaddleOCR and EasyOCR untested; cloud OCR rejected by team decision).
