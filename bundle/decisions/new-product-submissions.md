---
type: Decision
title: New Product submissions and Admin create-or-link
description: How Users submit a Product that is not in Fening and how Admins create it or link it to an existing one (ticket 15).
source: ["Admin search for another Product to link, user approval, 2026-12-24", "src/components/LinkProductSearch.tsx, src/lib/moreLinkCandidates.ts", "ticket 15 plan approved by the user, 2026-12-18", "supabase/migrations/20261218160000_new_product_submissions.sql", "src/lib/submissions.ts", "src/lib/likelyProducts.ts", "src/pages/SubmitNewProduct.tsx", "src/pages/Admin.tsx"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [submissions, admin, products, barcode, rls, supabase, decision]
---
# New Product submissions and Admin create-or-link

- New Products use the same table as price submissions, `price_submissions` (option A, chosen by the user over a separate table). A row is either for an existing Product (`product_id` set) or for a new one (`new_name`, `new_brand`, `new_category`, `new_size`, `new_unit`, optional `new_barcode`); check constraints refuse a mix or a missing value. One queue and one history for the Admin.
- A new-Product submission gets its `product_id` only when it is approved: then it points to the created or linked Product.
- Approving goes through `review_new_product(submission_id, link_to)`, which runs with the Admin's own rights (`security invoker`) and saves everything or nothing. Without `link_to` it creates the Product; with `link_to` it uses that Product, and is refused if that Store has a scraped price for it. Either way it adds a Listing with `origin` = `submission` (if the Store had none) and a Price with source `submission`. Rejecting uses `review_submission(id, false)`, which no longer approves new Products.
- A created Product has no variant attributes: its comparison group (`variant_key`) is just the category, and its size label is written like the scraper's ("0.5 l"). Creating is refused when another Product has the same barcode.
- Barcodes: no Store shows them online, so they come only from Users, typed from the package. The form checks the length and the check digit with `scrapers/lib/barcode.ts` (the scraper's own check, imported by the app); the database checks only digits and length. Store article codes and store-internal codes (weighed food) are refused.
- The Admin card lists up to five likely existing Products (`src/lib/likelyProducts.ts`): the same barcode first, then the most shared words of brand and name (diacritics folded), with a small bonus for the same size. Candidates are the Products of the same category plus any with the same barcode.
- **Search for any other Product (2026-12-24).** Under the suggestions the card has a search box, "Link to another product" (`LinkProductSearch.tsx`). It uses the same search as the Search page (every typed word in name, brand or category, diacritics folded), so the Admin can find a Product the suggestions missed, in any category. Up to 8 results are listed, without the Products already suggested (`moreLinkCandidates`); more than 8 shows "Type a more exact name". Linking is the same button and the same database rules as before, including the refusal when that Store already has a scraped price for the Product. No database change.
- The Admin cannot edit what the User typed: a wrong submission is rejected. Linking does not copy the submitted barcode onto the existing Product.
- The category list is written into the database check (the same ids as `src/lib/categories.ts`); a new category needs a new migration (the list was widened to the two-level categories on 2026-12-18, see [two-level categories](category-hierarchy.md)).

**Why:** the spec says nothing a User sends is public before an Admin approves it, and that approving a new Product either creates it or links it, so duplicates are avoided. Reusing the ticket 14 table and pattern kept the change small and the RLS rules in one place.
