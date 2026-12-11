# 04: Scraper ingest into Supabase

**What to build:** After a scraper run, every scraped Listing and its Price are stored in Supabase, even if the Listing is not linked to a Product yet. A new Price row appears only when the price, regular price or sale status changed; otherwise only the Listing's "last checked" date moves. Anyone can read Stores, Listings and Prices.

**Blocked by:** 01 (Bring the scraper onto main)

**Status:** done (2026-12-11), except the Store switch (ticket 02, postponed)

- [x] Tables for Stores, Listings and Prices exist; a Listing is unique per Store and the shop's product id and may have no Product
- [x] Each Price records its source (scraper, admin, submission) and observed date
- [x] A run uploads Listings and Prices using the secret key from a local, git-ignored environment file; the key never appears in the app or in Git
- [x] An unchanged price only updates "last checked"; a changed price adds a row
- [x] Running the same data twice creates no duplicates
- [x] `node:test` covers "save a Price row only when something changed"
- [x] RLS: everyone can read; only the scraper's secret key can write; checklist rows added
- [ ] Real Store runs only happen for Stores enabled in ticket 02 (postponed with ticket 02)
