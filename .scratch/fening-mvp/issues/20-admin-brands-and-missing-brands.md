# 20: Admin brands and missing brands

**What to build:** The list of known brands moves from `scrapers/lib/brands.ts` into a `brands` table in Supabase, with each brand's other spellings. The matcher reads brands from the table. A new "Missing brands" tab in the Admin page lists every Product without a brand. For each one, the Admin picks a brand from the list (with suggestions, and the option to add a new brand) or marks it "no brand, on purpose", for example for fruit and vegetables. Admins can also add another spelling to a brand, and the next match run applies it to every product whose name contains it. Brands set by an Admin are kept: the next match run never erases them.

**Blocked by:** 03 (Sign up, log in, log out, with roles), 05 (Matching into Supabase)

**Status:** done (parts 1 and 2 merged, #28 and #29; part 3 on `feature/brand-spellings`)

- [x] A `brands` table holds every brand and its spellings, filled once from `brands.ts`
- [x] The matcher reads brands from the table and gives the same results as before
- [x] Only Admins can open the "Missing brands" tab, add brands or add spellings
- [x] Each Product without a brand appears in the tab until it gets a brand or is marked "no brand, on purpose"
- [x] The Admin picks a brand with suggestions and can add a new one if it's missing
- [x] A brand set by an Admin survives the next `npm run match`
- [x] Adding a spelling gives the brand to every matching product on the next match run
- [x] Explicit grants, RLS, and a row in `bundle/process/rls-checklist.md` for the new table
- [x] Manual test checklist included in the pull request

Not blocked by ticket 13. Large: split it when building, for example (1) `brands` table and matcher reading it, (2) "Missing brands" tab, (3) adding spellings.
