---
type: Decision
title: Receipt submissions
description: How Users send several prices from one receipt photo, and how Admins review them (ticket 17).
source: ["ticket 17 plan approved by the user, 2026-12-20", "receipt price fix approved by the user, 2026-12-24", "supabase/migrations/20261220152737_receipt_submissions.sql", "src/pages/SubmitReceipt.tsx", "src/lib/receiptReader.ts", "src/lib/receiptDraft.ts", "src/lib/submissions.ts"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [submissions, receipts, ocr, admin, supabase, decision]
---
# Receipt submissions

- **Separate page** `/submit/receipt`; the two single-price forms stay. One photo, one Store, one date, many lines. Each sent line is its own row in `price_submissions`, linked through `receipt_id` to a row in `receipt_submissions`.
- **The User decides everything.** OCR starts with a "Read receipt" button, its lines start unticked, and it never overwrites typed values. Lines with an online price are marked and not sent. The price sent is for one piece.
- **Reading** (`receiptReader.ts`): OCR mixes up rows but not their order, so names, quantities, prices and totals are paired by order, then checked with maths (quantity x price, and the receipt total). A unit price that cannot be placed is worked out as line total ÷ quantity and marked unsure, but only for whole quantities that divide into exact cents (for weighed goods, rounding could be one cent wrong). Any other value that cannot be placed stays empty; a failed check marks the price unsure. Stray "X" signs and symbols next to a price are ignored.
- **Nothing is uploaded before "Send".** The photo goes first, then the database function `submit_receipt` saves the receipt and all its lines, or nothing. If it fails, the app removes the photo.
- **The unsent draft** is kept in the memory of the browser tab, so it survives visiting another page. Sending, logging out, "Start over", a reload or closing the tab clears it. It is not saved on the device, because a receipt photo could stay behind on a shared computer.
- **Admin review:** lines of one receipt are grouped under its photo, but approved or rejected one by one. There is no "Approve all" button.
- **Photo deletion:** the Admin's browser deletes the photo after the last line is decided, and looks for leftovers each time the Admin page opens. The database refuses to delete a photo while a line is pending. See [receipt images](receipt-images-privacy.md).

**Why the browser deletes the photo:** Supabase Storage files must be deleted through its API, not with SQL, and this needs no server or secret key.

**Known limit:** if no Admin opens the Admin page, a leftover photo waits until one does.
