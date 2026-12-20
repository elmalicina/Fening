---
type: Decision
title: Product suggestions for receipt lines
description: How the receipt page ranks the most likely Products for a line, and what it cannot recognise (ticket 18).
source: ["ticket 18 plan approved by the user, 2026-12-20", "src/lib/receiptSuggestions.ts", "src/lib/receiptSuggestions.test.ts", "trial on the scraper data of 2026-12-11"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [receipts, suggestions, matching, scraper, decision]
---
# Product suggestions for receipt lines

A ticked line that OCR read shows up to 5 Products ("Is it one of these?") above the search. Nothing is picked automatically; search and "New product" stay. Lines added by hand have no suggestions.

- **Shared code:** names are taken apart with the scraper's `normalize.ts` and `size.ts`, so the app and the scraper read them the same way. A copy would drift apart over time. These files must stay free of Node.js imports (`CLAUDE.md` section 14).
- **Score:** the share of words two names have in common (`diceSimilarity`). A shortened word of at least 3 letters counts when it is the beginning of the other word ("mlij", "mlijeko"), a bit less than a whole word. The same package size raises the score, another size lowers it. Numbers must be equal, and a number or size alone is never enough.
- **Weak suggestions are hidden,** so a line can have fewer than 3, or none. The limits were tuned on real product names.
- **Ranking runs in the browser.** All Products (about 3200) are loaded once, when OCR has found a line. A database function would need a migration and could not use the scraper's code. While they load the line says so, and if loading fails it offers "Try again"; the search always works.
- **Separate from the Admin's suggestions** (`likelyProducts.ts`, [new Product submissions](new-product-submissions.md)): those compare whole words inside one category, and a receipt line has shortened words and no category.

**Known limits:** shortenings without vowels ("MLJ") are not recognised. A Product that Fening does not have can get a wrong suggestion: "SIR GAUDA 400G" offers "siroke" pasta. Remembering receipt names is ticket 19.
