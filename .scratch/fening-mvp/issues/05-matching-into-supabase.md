# 05: Matching into Supabase

**What to build:** After ingest, a separate matching step links Listings that are the same item to one Product (confirmed decision, barcode, exact name, then fuzzy name of 0.90 or more). Pairs scoring between 0.70 and 0.90 land in a review queue for Admins. Admin decisions stored in Supabase are read at the start of every run and never asked again. Listings and price history are never deleted by matching.

**Blocked by:** 04 (Scraper ingest into Supabase)

**Status:** ready-for-agent

- [ ] Tables exist for Products, Match decisions (confirmed or rejected pair) and Match review items
- [ ] Matching runs as its own step after ingest and can be re-run without scraping again
- [ ] Confident matches set the Listing's Product; uncertain pairs become review items
- [ ] Confirmed and rejected decisions from Supabase override the matcher on the next run
- [ ] The scraper's existing confirmed matches are imported once
- [ ] No Listing or Price is ever deleted by matching
- [ ] `node:test` covers: decisions reused and not re-queued, unmatched Listings kept
- [ ] RLS: everyone reads Products; only Admins read and resolve review items; checklist rows added
