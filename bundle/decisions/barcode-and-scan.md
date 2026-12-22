---
type: Decision
title: Barcodes and the Scan page
description: Admins type a Product's barcode; a logged-in User takes a photo of a package and sees the Product's prices in each Store. The number is read with the receipt OCR and trusted only with a correct check digit.
source: ["barcode and scan, user approval, 2026-12-22", "supabase/migrations/20261222185205_admin_set_barcode.sql", "Tropic product page and API checked read-only, 2026-12-22", "real-Chrome test with a drawn barcode image, 2026-12-22", "user screenshot of /scan finding a Product, 2026-12-22"]
verified: 2026-12-22
timestamp: 2026-12-22
tags: [barcode, scan, ocr, admin, matching, supabase, decision]
---
# Barcodes and the Scan page

- **Why barcodes are typed by hand.** No Store gives barcodes in its data: Tropic's API has only its own `sku`, Amko and Bingo show none. Tropic's product pages do show a GTIN (`GTIN: …` in the page), but reading it means one request per Product (about 2,950, roughly 75 minutes), and the [source policy](scraper-source-policy.md) covers only Tropic's public API. The user decided not to scrape it. So `products.barcode` holds only barcodes typed in the app: by a User in a new-Product submission ([ticket 15](new-product-submissions.md)) or by an Admin, as below.
- **Admin area, tab "Barcodes".** The Admin searches a Product by name. Each card shows the picture (click to enlarge), the current barcode, a box that checks the number while typing, "Save barcode" or "Change barcode", and "Remove barcode". The check digit is tested in the app (`checkBarcode`, the same rule as the scraper and the submission form).
- **Database rules** (migration `20261222185205_admin_set_barcode.sql`): a barcode is 8 or 12 to 14 digits (`products_barcode_format`); two Products never share one (unique index `products_barcode_unique`, empty barcodes allowed); Admins may change the `barcode` column, through the same policy as brands ("Admins set product brands"). There is no new function and no new table.
- **`npm run match` keeps a typed barcode.** Without this, the next match run would set it back to empty, because no Store gives one. `keepStoredBarcodes` (`scrapers/lib/products.ts`, used in `scrapers/match.ts`) keeps the stored barcode; a barcode found in the Listings would win.
- **Scan page, `/scan`, logged-in Users only** (Guests see the "Log in" message). A link "Scan its barcode" is under the Search title; there is no tab in the phone bar, which is already full.
  - The User takes a photo (on a phone the camera opens), or types the number.
  - The photo is made smaller and read by the receipt OCR in the browser ([OCR engine](ocr-engine.md)); it never leaves the device. `barcodesFromText` keeps only numbers of 8, 12, 13 or 14 digits with a correct check digit, joins digit pieces that sit next to each other on one line, and never joins across lines. A misread digit almost always fails the check, so a wrong Product is not shown.
  - A Product with that barcode is shown with its picture and one price per Store, cheapest first. The rules are Compare's: the cheapest Listing in stock, an ended sale counts at the regular price, a price checked more than 7 days ago says "may be outdated", an out-of-stock price comes last. Buttons: "Add to my list" (the current list, like Search), "Compare prices", "Scan another".
  - No Product: "Product not found" and a link to the new-Product form with the barcode filled in.
- **Why OCR and not a barcode library.** No new dependency, it works on iPhones (the browser's own `BarcodeDetector` does not), and the check digit makes it safe. Limits: it reads a photo, not a live picture; the first read downloads the model (about 45 MB, then saved by the browser on HTTPS); small, curved or shiny digits may need a second photo.
- **Known limits.** Amko and Bingo Listings never get the barcode, they share the Product that has it. A Product a User submits is compared with an existing one only if the Admin links it ([new Product submissions](new-product-submissions.md)). An Admin can type a wrong barcode: nothing checks it against the package.
- **Where it lives.** `src/lib/barcodeFromText.ts`, `barcodeMessages.ts`, `scanPrices.ts` (pure, tested), `productBarcode.ts` and `getProductByBarcode` in `products.ts` (database access), `src/pages/Scan.tsx`, `src/components/ProductBarcodes.tsx`, `bestOffer` exported from `compare.ts`. RLS is in the [RLS checklist](../process/rls-checklist.md).
