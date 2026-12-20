---
type: Decision
title: Product suggestions and New product fields for receipt lines
description: How the receipt page ranks the most likely Products for a line (ticket 18), and how it fills in the New product fields.
source: ["ticket 18 plan approved by the user, 2026-12-20", "src/lib/receiptSuggestions.ts", "src/lib/receiptSuggestions.test.ts", "New product fields approved by the user, 2026-12-20", "src/lib/receiptNewProduct.ts", "trial on the scraper data of 2026-12-11"]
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

**Known limits of the suggestions:** shortenings without vowels ("MLJ") are not recognised. A Product that Fening does not have can get a wrong suggestion: "SIR GAUDA 400G" offers "siroke" pasta. Remembering receipt names: see [receipt aliases](receipt-aliases.md) (ticket 19).

## Filling in "New product"

Choosing "New product" on a line OCR read fills in the name, brand, size and unit (`src/lib/receiptNewProduct.ts`).

- **Only empty fields** are filled; size and unit only together, so a typed "500" never becomes "500 l". The category and barcode are never filled in. Lines added by hand are not filled in.
- **Brand, in this order:** a known brand written out (the scraper's list, or a brand of any Product in Fening); a shortened known brand ("DUK" is Dukat); the first word that no Product has ("SNICKERS" before Fening had it). A short list of ordinary words ("cips", "pivo") is never taken for a brand.
- **The brand is a guess, so the form says so:** "This brand was filled in automatically and may be wrong. Please check it." The message goes away when the User changes the brand.
- **Why guess at all:** the user asked for it, so there is less to type. In a trial on 306 real names with the true brand hidden, an early version guessed 188 right, 41 wrong, and gave nothing for 77.

**Known limits:** an unknown brand of two words is cut in half ("COCA COLA" gives "Coca"). A multipack ("6X1,5L") gets no size. OCR mistakes stay in the name. Before the Products are loaded, only brands from the scraper's list are recognised.
