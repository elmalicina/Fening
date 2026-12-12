# 05: Matching into Supabase

**What to build:** After ingest, a separate matching step links Listings that are the same item to one Product (confirmed decision, barcode, exact name, then fuzzy name of 0.90 or more). Pairs scoring between 0.70 and 0.90 land in a review queue for Admins. Admin decisions stored in Supabase are read at the start of every run and never asked again. Listings and price history are never deleted by matching.

**Blocked by:** 04 (Scraper ingest into Supabase)

**Status:** done (2026-12-11)

- [x] Tables exist for Products, Match decisions (confirmed or rejected pair) and Match review items
- [x] Matching runs as its own step after ingest and can be re-run without scraping again
- [x] Confident matches set the Listing's Product; uncertain pairs become review items
- [x] Confirmed and rejected decisions from Supabase override the matcher on the next run
- [x] The scraper's existing confirmed matches are imported once
- [x] No Listing or Price is ever deleted by matching
- [x] `node:test` covers: decisions reused and not re-queued, unmatched Listings kept
- [x] RLS: everyone reads Products; only Admins read and resolve review items; checklist rows added (Admins read; resolving comes with ticket 13; Admin read not yet tested by hand)
