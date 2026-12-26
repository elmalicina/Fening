---
type: Event
title: Completed tasks (Phase 0, scraper integration, Phase 1, tickets 03 to 20, full scraping, macOS check, design system)
description: What has been finished and approved so far.
source: ["mobile menu and Admin tabs fixed, 2026-12-26", "search lists of sweets done, 2026-12-24", "sweets and dairy subcategories added to the scraper, 2026-12-24", "wrong product matches corrected, 2026-12-24", "Admin search for another Product to link done, 2026-12-24", "receipt price fix done, 2026-12-24", "Google button removed and forgot-password tried, 2026-12-24", "pull request #42 merged, git log, 2026-12-24", "new colours and mascots done, 2026-12-24", "Konzum removed, 2026-12-23", "Bosnian interface done, 2026-12-23", "pull request #39 merged, git log, 2026-12-23", "merge status of old entries checked against git log, 2026-12-23", "pull requests #34 to #38 merged, git log, 2026-12-22", "sign-up and Profile tab done, tested by the user, 2026-12-22", "search order and chocolate grouping done, tested by the user, 2026-12-21", "barcode and scan done, 2026-12-22", "ticket 19 done, tested by the user, 2026-12-20", "pull request #33 merged, gh, 2026-12-20", "New product fields done, tested by the user, 2026-12-20", "pull request #32 merged, gh, 2026-12-20", "ticket 18 done, tested by the user, 2026-12-20", "pull request #31 merged, git log, 2026-12-20", "ticket 17 done, 2026-12-20", "pull request #30 merged, git log, 2026-12-19", "ticket 20 done, 2026-12-19", "pull requests #28 and #29 merged, git log, 2026-12-19", "ticket 16 done, 2026-12-18", "pull requests #24 to #26 merged, gh, 2026-12-18", "two-level categories done, 2026-12-18", "pull request #20 merged, git log, 2026-12-17", "ticket 15 done, 2026-12-18", "pull requests #21 and #22 merged, gh, 2026-12-18", "ticket 13 commit 3c44059", "ticket 12 done, 2026-12-17", "ticket 14 done, 2026-12-16", "pull requests #14 to #18 merged, gh, 2026-12-16", "ticket 11 done, 2026-12-15", "ticket 10 done, 2026-12-15", "ticket 09 done, 2026-12-15", "git log", "conversation approvals, 2026-12-04", "conversation approvals, 2026-12-05", "pull request #2 merged, 2026-12-05", "Phase 1 requirements interview, 2026-12-07", "ticket 03 work and manual tests reported by the user, 2026-12-10", "scraper full-category run, 2026-12-11", "match review approved by the user, 2026-12-11", "ticket 04 ingest run, 2026-12-11", "ticket 05 match run, 2026-12-11", "pull requests #4 to #11 merged, checked with gh, 2026-12-14", "macOS environment check, 2026-12-14", "ticket 08 browser test reported by the user, 2026-12-14", "pull request #12 merged, git log, 2026-12-14", "design system work, 2026-12-14"]
verified: 2026-12-26
timestamp: 2026-12-26
tags: [progress, phase-0, phase-1, milestone-m1, milestone-m2, milestone-m3, design]
---
# Completed tasks

Phase 0 (project setup), all on 2026-12-04:

1. **Skills link:** skills visible to Claude Code through a link plus an automatic setup script. See [the decision](../decisions/skills-in-agents-folder.md).
2. **GitHub connection:** repository initialised, `.gitignore` combined, pushed without force. See [repository](../project/repository.md).
3. **OKF Wiki:** this wiki, hooks off, validated with a local `.venv`.
4. **Supabase:** pinned client, shared `src/lib/supabase.ts`, `.env.local` corrected to `VITE_` names, `npm run check:supabase` passes. See [the decision](../decisions/supabase-client-publishable-key.md).
5. **Matt Pocock skills:** configured in `CLAUDE.md` section 12 and `docs/agents/`. See [the decision](../decisions/agent-skills-configuration.md).

6. **Environment verification** (fresh clone of `main`, README steps): `npm ci` links 43 skills, lint and build pass, `check:supabase` gives a clear error without `.env.local` and OK with it, the wiki validates, only `.env.example` is tracked. Windows only.

7. **GitHub CLI and triage labels:** `gh` authenticated as `elmalicina` (scopes: repo, workflow, read:org, gist). Created `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human` on `elmalicina/Fening`; `wontfix` already existed. Names match `docs/agents/triage-labels.md`.

8. **Collaborators:** Ajša and Merjem added to the GitHub repository (reported by the user).

9. **Cross-platform review:** `README.md` now has install table, GitHub CLI and wiki steps for Windows and macOS. See [cross-platform status](../process/cross-platform-status.md). macOS not yet tested.

**Phase 0 is complete.**

## Scraper integration (2026-12-05)

10. **Grocery scraper integration**, merged into `main` through pull request #2 on 2026-12-05 (this is ticket 01): the scraper the user copied in was ported to TypeScript in `scrapers/`, with fixed paths, optional images, retries, isolated store failures and hybrid product matching. See [the decision](../decisions/scraper-product-matching.md).
    - Tests: `npm run test:scrapers` gives 62/62. Lint, the app build and `typecheck:scrapers` pass. Categories, sizes and unit prices are the same as the old output for all 553 local products. 15 cross-store matches were checked by hand.
    - A very small, slow live run worked for Tropic, Amko and Bingo. Windows only.

## Phase 1 (requirements), 2026-12-05 to 2026-12-07

11. **MVP requirements** gathered with Grill With Docs and approved, including the team's revision (receipt scanning for submissions, exact-product lists, price-free selection). See [MVP requirements](../project/requirements.md). No app feature implemented yet.
12. **Specification and tickets** (To Spec, To Tickets): spec kept local in `docs/spec/mvp-spec.md` (not published as a GitHub Issue, by team choice); 19 tickets as local files in `.scratch/fening-mvp/issues/` with blocking order. Test seams confirmed: price comparison, receipt reading, scraper ingest and matching.

## Milestone M1: ticket 03, accounts and roles (2026-12-08 to 2026-12-10)

13. **Ticket 03 done**, on branch `feature/user-registration`, merged as pull requests #4 and #5.
    - Built: React Router pages, sign-up with validation (email format, password rules, confirm password, "email already exists" message), log in, log out, the `profiles` table with RLS and an automatic profile on sign-up, an Admin-only placeholder page guarded by role, and the [RLS checklist](../process/rls-checklist.md).
    - Database: `supabase/migrations/20261208000000_create_profiles.sql` was run by hand in the Supabase SQL Editor on the shared project. Do not run it again.
    - Tests, all by hand and reported by the user: sign-up with confirmation email, log in, log out, duplicate email, validation messages, the three RLS checks, four `/admin` cases (guest, user, admin, logout on the page), phone layout. Lint, build and wiki validation pass.
    - Known choices: sign-up reveals whether an email is registered; password rules are checked in the browser only.

## Scraper: full categories (2026-12-11)

14. **Scraper reads whole categories**, on branch `feature/scraper-improvement` (not committed yet, by the user's choice). See [the decision](../decisions/scraper-full-pagination.md).
    - Files: new `scrapers/lib/paging.ts` and `scrapers/test/paging.test.ts`; changed `stores/tropic.ts`, `stores/amko.ts`, `stores/types.ts`, `scrape.ts`, `basket.ts`, `config.ts`, `README.md`.
    - Tests: `typecheck:scrapers` passes, `test:scrapers` gives 66/66 (4 new paging tests). Live run into `scrapers/data/full-test`: 3,261 listings, 34 cross-store matches (was 15), 38 review pairs. Windows only.
    - Sources checked and recorded in the [source policy](../decisions/scraper-source-policy.md).

15. **First review of match pairs** (2026-12-11): Claude suggested a verdict for all 38 review pairs; the user approved the "same product" ones. 23 pairs are now in `scrapers/mappings/confirmed.json` (`sameAs`), checked by name only, not on the shelf. Two suggested pairs were dropped because the Amko product was already matched to another Tropic listing. `notSame` stays empty by the user's choice.
    - Result after `scrape:build -- --out=full-test`: **56 products comparable between Tropic and Amko** (22 in stock in both), 16 pairs left in the review queue.
    - Bingo: 0 matches. Its online shop has 29 items (appliances, flowers, meat and produce by the kg, own bakery), none of them a branded basket product.

## Milestone M1: ticket 04, scraper ingest into Supabase (2026-12-11)

16. **Ticket 04 done**, on branch `feature/creating-database1`, merged as pull request #7. Done on macOS.
    - Built: tables `stores` (Tropic, Amko, Bingo, Konzum), `listings`, `prices` and the view `latest_prices`, with RLS (see the [RLS checklist](../process/rls-checklist.md)); the command `npm run ingest` (`scrapers/ingest.ts`, logic in `scrapers/lib/ingest.ts`) with `--from`, `--dry-run` and store names.
    - Rules: every scraped product becomes a Listing; a Price row only when price, regular price or sale status changed; data older than what is stored is skipped; listings and prices cannot be deleted.
    - Database: migration `20261211120000_create_stores_listings_prices.sql` applied with the [Supabase CLI](../decisions/supabase-cli-migrations.md); `profiles` untouched.
    - Data: the 2026-12-11 files (`--from=full-test`) uploaded: 3,261 listings and 3,261 prices (Tropic 2947, Amko 285, Bingo 29).
    - Tests: `test:scrapers` 81/81 (17 new ingest tests), `typecheck:scrapers`, lint and app type check pass. A second upload of the same files added 0 prices; a dry run with the 2026-12-05 files skipped every stored product; Guests can read the new tables and not `profiles`.
    - Not done: the per-Store switch (ticket 02, postponed); write attempts as a Guest not yet tried by hand.

## Milestone M1: ticket 05, matching into Supabase (2026-12-11)

17. **Ticket 05 done**, on branch `feature/matching-products`, merged as pull request #8. Done on macOS.
    - Built: tables `products`, `match_decisions`, `match_review_items`; `listings.product_id` and `listings.queries`; `private.is_admin()` and RLS (see the [RLS checklist](../process/rls-checklist.md)); the command `npm run match` (`scrapers/match.ts`, logic in `scrapers/lib/products.ts`) with `--dry-run` and `--import-confirmed`. The matcher itself is unchanged.
    - Rules: every Listing gets a Product; product ids stay stable between runs; decisions always win and are never reviewed again; products, decisions, listings and prices are never deleted; only the review list is refreshed.
    - Database: migration `20261211150000_create_products_and_matching.sql` applied with the [Supabase CLI](../decisions/supabase-cli-migrations.md); the 2026-12-11 data uploaded again to fill `queries` (0 new prices).
    - Result: 3,200 products, **56 sold by Tropic and Amko**, 16 review pairs, 23 decisions imported from `confirmed.json`; the same numbers as the local catalog.
    - Tests: `test:scrapers` 99/99 (18 new), `typecheck:scrapers`, lint and build pass. A second `npm run match` changed nothing; a second import added no decisions; Guests read products but not decisions or review items.
    - Not done: Admin and regular-user reads of the review list not yet tried by hand.

## Merged pull requests (checked 2026-12-14)

18. Pull requests #4 and #5 (ticket 03), #6 (full-category scraping), #7 (ticket 04), #8 (ticket 05), #9 (ticket 06, OCR spike) and #3 (requirements docs) are merged into `main`.

## macOS environment check (2026-12-14)

19. **macOS verified** on Merjem's laptop (Node 26, Python 3.15): skills link, `check:supabase`, wiki validation, lint, build, `typecheck:scrapers` and `test:scrapers` (103/103) pass; `gh` logged in with write access. Details in [cross-platform status](../process/cross-platform-status.md).

## Milestone M2: tickets 07 and 08

20. **Ticket 07 merged** (pull requests #10 and #11): search by name or brand without diacritics, category browsing, results grouped by Comparison group, no prices. Migration `20261213192125_add_product_search_text.sql`. The team decided not to build the product details page (`getProduct()` in `src/lib/products.ts` is used only by the compare page).
    - Also in the final commit: closed group cards with readable names (`groupTitle`), product pictures (the Listing's `image_url`, read from the store's site), "Ostalo" split into types by word rules in `src/lib/ostaloTypes.ts` (app only), and new rules in `scrapers/basket.ts`: flavoured milk counts as Mlijeko with an `okus` detail, and water separates plain from flavoured and vitamin drinks (juices and iced tea leave Voda). Both rules were applied to the shared database with `npm run match` on 2026-12-14 (164 and 54 products updated, nothing created or deleted). Tests: `test:scrapers` 102 pass, 1 skipped.

21. **Ticket 08 merged** (Guest list, pull request #12). Done on macOS.
    - Built: `src/lib/guestList.ts` (add, quantity 1 to 99, remove, load and save), `src/lib/useGuestList.ts`, the `/list` page and an "Add to list" button in search. Stored in `localStorage` (`fening.guestList.v1`), never in Supabase; no prices shown. Each item keeps a small copy of the Product (id, name, brand, size, variant).
    - Open tabs stay in step through the browser's `storage` event, so one tab cannot overwrite another tab's changes.
    - Everyone could use it until named lists existed (ticket 11), by the user's choice. Since ticket 11 it is for Guests and kept in `sessionStorage` (see item 24).
    - Tests: lint and build pass; the list functions were checked with a throwaway `node:test` file (5/5, not kept: there is no test command for app code). The user ran the manual browser checklist, including two tabs: all passed.
    - Known limits: one browser and device only (tickets 11 and 12); names are a copy and can get old (ticket 09 reloads Products anyway).

## Design system (2026-12-14)

22. **Design system from the logo**, merged (pull request #13). See [the decision](../decisions/design-system.md).
    - Built: tokens and fonts, logo files and favicon, `AppLayout` with bottom navigation on phones and top navigation on desktop, `Button`, `TextField`, `NavIcon`, `buttonClass`; Home, Search, Guest list, Log in, Sign up and Admin use them. `src/App.css` (unused) deleted. No new dependency.
    - Merged with `main` (tickets 07 and 08): search keeps its groups, pictures and "Add to list"; the navigation has a List link.
    - Also added: the UI/UX Pro Max skill (`.agents/skills/ui-ux-pro-max`, in `skills-lock.json`) and `.claude/launch.json` (starts `npm run dev` for Claude's browser preview).
    - Tests: lint and build pass. In the browser: Home and Search at 1280px, Home at 375px, Sign up error messages at 375px. Windows only.
    - Not done: log in with a real account and the Admin page not yet tried by hand; leftover Vite files (`public/favicon.svg`, `public/icons.svg`, `src/assets/`) not deleted.

## Milestone M3: ticket 09, compare the list across Stores (2026-12-15)

23. **Ticket 09 merged** (pull request #14). Done on macOS.
    - Built: `src/lib/compare.ts` (pure comparison module, no Supabase or React), `src/lib/prices.ts` (reads Stores, Listings and `latest_prices`), the `/compare` page (whole list) and `/compare?product=<id>` ("Compare this product"), a "Compare stores" button on the list and "Compare prices" in search. No database change, no new dependency.
    - Rules (approved by the user): missing prices never count as 0 and are listed; only the exact Product, never a substitute; complete Stores first by total, cheapest marked (ties: all); incomplete Stores by fewest missing items, then total (total alone would put a Store with no prices first); active sale price used, the regular price after `sale_valid_to`; out-of-stock (online) Listings still count, labelled, because online stock is not the shelf; two Listings of one Product in one Store: the cheapest in stock; a scraped price's age comes from the Listing's `last_checked_at` (a Price row is only added on change); "may be outdated" when older than 7 days (`OUTDATED_AFTER_DAYS`, exactly 7 is fresh); "Last verified" is the oldest item date of the Store.
    - Money is added in cents; dates are `YYYY-MM-DD` in the user's time zone.
    - Tests: new `npm test` (`node --test "src/**/*.test.ts"`; test files are type-checked by `tsconfig.node.json`, left out of `tsconfig.app.json`): 24/24. Four rules were broken on purpose in a copy and each made a test fail. Lint and build pass. The page's queries were run on real data with the module. The user tested the page in the browser: works.
    - Data: only 59 Products have prices in both Tropic and Amko; Bingo and Konzum show "No prices yet". All prices are from 2026-12-11.
    - Known limits: the build warns the main chunk is just over 500 kB (only a warning); prices load on each visit (no cache).

## Milestone M3: ticket 10, split-across-Stores suggestion (2026-12-15)

24. **Ticket 10 merged** (pull request #16). Windows.
    - Built: `splitAcrossStores` in `src/lib/compare.ts` (same input as `compareStores`, reuses its price rules) and a "Save more by splitting" block on `/compare`, under the Store cards, for the whole list only. No database change, no new dependency.
    - Rules (approved by the user): items no Store sells are listed as unavailable and never counted; the saving is measured against the cheapest Store that sells every available item; a price tie goes to that base Store, otherwise the first Store A-Z; no suggestion when splitting saves nothing, for a single item, for an empty list or when nothing is sold anywhere; **if no single Store sells everything, the split is still shown, without a saving** (buying at several Stores is then the only way); money is added in cents.
    - Tests: written test first with the `tdd` skill, seam = `splitAcrossStores`; `npm test` gives 33/33 (9 new). Lint and build pass. The user tried the block in the browser on real data. Three of the new tests (alphabetical tie, one item or empty list, exact cents) passed the first time because earlier code already followed those rules.
    - Known limits: the "Compare this product" view has no split (one item cannot be split); the code that builds a price line appears in both `compareStores` and the split helper (a cleanup for review, not done).

## Milestone M2: ticket 11, named lists for Users (2026-12-15)

25. **Ticket 11 merged** (pull request #17). Done on Windows.
    - Database: tables `shopping_lists` and `shopping_list_items` with RLS, owner only (see the [RLS checklist](../process/rls-checklist.md)). Migration `20261215120000_create_shopping_lists.sql` applied with the [Supabase CLI](../decisions/supabase-cli-migrations.md).
    - Built: `src/lib/namedLists.ts` (lists and items through Supabase), `listNames.ts` ("Unnamed list N"), `currentList.ts` (the list chosen last, per account, in `localStorage`), `validateListName` (1 to 60 characters); pages `/lists` (newest first, "+ New list") and `/lists/:id` (rename, delete, quantities, "Compare stores"); `RequireLogin` and `SignInPrompt` (a `<dialog>`).
    - Search: "Add to list" stays on search. A User's product goes to the current list ("Unnamed list 1" is made when they have none); with two or more lists a navy "Adding products to … Change ▾" bar above the search box switches it. The "My list (N)" link was removed.
    - Compare: `/compare?list=<id>` compares a saved list; someone else's list shows "not found".
    - Guests: the Guest list now lasts until the tab closes ([decision](../decisions/guest-list-session.md)). "New list" and "Rename" buttons open a sign-in window.
    - Tests: `npm test` 38/38 (14 new: list names and the name check), lint and build pass. In the browser as a Guest: the sign-in window, the temporary list and its notice, Guest reads and writes refused by RLS. The user tested as a logged-in User: lists, names, search and the chooser, compare, and another user's list not found.
    - Not done: RLS checks 3 and 4 not tried by hand; saving the Guest list into a named list after login is ticket 12.

## Milestone M3: ticket 14, price submissions and Admin review (2026-12-16)

26. **Ticket 14 done**, on branch `feature/price-submission`, merged as pull request #19. Done on macOS. Rules and reasons: [price submissions](../decisions/price-submissions.md).
    - Database: migration `20261216182959_create_price_submissions.sql` (made with `npx supabase migration new`) applied by the user with the Supabase CLI v3 (`db push --remote`, after a dry run that listed only this file). Before that, all six migrations and 32 RLS checks passed on PGlite in a throwaway folder (two rules broken on purpose in a copy made the test fail).
    - Matcher: `scrapers/match.ts` reads only `origin` = `scraper` Listings (`scrapedListingsOnly`, with a test).
    - App: `/submit?product=<id>` form (store, price, date), `/submissions` ("My submissions", nav item "Prices"), "Submit a price" in search and "Know the price? Submit it" for missing items on the compare page, Admin area with Waiting and History tabs. New `src/lib/submissions.ts`, `src/lib/review.ts`, `src/components/StatusBadge.tsx`.
    - Tests: `npm test` 66/66 (19 new: price and date checks, price warning), `test:scrapers` 104/104, lint and build pass. On the real database a Guest is refused reading, inserting and `review_submission`. The user tested in the browser as a User and as an Admin: submitting, statuses, rejecting (two clearly wrong prices and one test price) and approving two real Bingo prices (Grand Gold coffee 200 g 6.95 KM, Meggle milk 3.2% 1 l 2.25 KM), and the Admin History tab showing all five submissions with their status.

## Milestone M3: ticket 12, save the Guest list after login (2026-12-17)

27. **Ticket 12 merged** (pull request #21). Done on Windows.
    - Built: `src/components/SaveGuestList.tsx` (the "Save this list as…" window and a reminder on "My lists"), `createListWithItems` in `src/lib/namedLists.ts` (same Products, quantities and order; the list is deleted again if its items cannot be saved), and a "changed" message in `guestList.ts` / `useGuestList.ts` so all parts of the page see the same list. No database change, no new dependency.
    - Rules: the window appears after login only when the temporary list has items; "Save" clears the temporary list and opens the new one; "Not now" keeps it until the next login, with a reminder on "My lists"; "Delete the temporary list" throws it away.
    - Tests: lint and build pass, `npm test` 66/66 (none of them covers the new window). The user tested in the browser and reported that everything works.

## Milestone M3: ticket 13, Admin match review screen (2026-12-18)

28. **Ticket 13 merged** (pull request #22).
    - Database: migration `20261218120000_admin_match_review.sql`, applied with the [Supabase CLI](../decisions/supabase-cli-migrations.md). New function `resolve_match_review(item_id, same)` (runs with the Admin's own rights): saves the decision in the Admin's name, removes the pair from the review list and, on "same", moves the Listings of the smaller Product to the bigger one straight away, so nobody has to run `npm run match` first.
    - App: "Product matches" tab in the Admin area (`src/components/MatchReview.tsx`, `src/lib/matchReview.ts`).
    - Known issue: the Product emptied by a merge is not deleted, and shopping list items that point to it are not moved (left for a later ticket).
    - Tests: the results were not recorded in the wiki. The RLS checks 6 and 7 for ticket 13 are still marked "not yet tried by hand" in the [RLS checklist](../process/rls-checklist.md).

## Milestone M3: ticket 15, submit a new Product, plus Admin create-or-link (2026-12-18)

29. **Ticket 15 merged** (pull request #24). Done on Windows. Rules and reasons: [new Product submissions](../decisions/new-product-submissions.md).
    - Database: migration `20261218160000_new_product_submissions.sql` applied with the Supabase CLI (`db push --remote`, after a dry run that listed only this file). It adds the new-Product columns to `price_submissions`, lets Admins add Products, adds `review_new_product(submission_id, link_to)` and makes `review_submission` refuse to approve a new Product.
    - App: `/submit/new` form (`src/pages/SubmitNewProduct.tsx`) with the link "Submit a new product" under search results; checks in `src/lib/validation.ts` (the barcode uses `scrapers/lib/barcode.ts`); a "New product" card in the Admin queue with up to five likely existing Products (`src/lib/likelyProducts.ts`), "Link to this", "Create new product" and "Reject"; "new product" shown in the Admin history and in "My submissions". No new dependency.
    - Tests: `npm test` 88/88 (22 new: form checks and the ranking of likely Products), lint and build pass. In the browser: empty form and a wrong barcode show their errors without calling the database; two test submissions for Konzum were sent (as an Admin) and rejected in the Admin area; the likely Products were sensible (the right Grand Gold 200 g coffee came first); search found no new Product afterwards. As a regular User: no Admin area, and the database refused `review_new_product`, adding a Product, a submission with both kinds of values and one with a missing unit; the User read no one else's submissions.
    - The user tested create and link with real products: "Create new product" made Polimark mustard 300 g (Amko, 3.00 KM, with a barcode) with its Listing and Price; "Link to this" added a Konzum price (1.35 KM) to the existing Dukat milk 0.5% 1 l, with no duplicate. Checked in the database the same day.
    - Not yet tested: the duplicate-barcode check, and linking to a Product whose Store has a scraped price. See the [RLS checklist](../process/rls-checklist.md).

## Scraper category cleanup and two-level categories (2026-12-17 to 2026-12-18)

30. **Scraper category cleanup merged** (pull request #20). Non-rice products left Riža, non-sugar left Šećer, cocoa, hot chocolate and coffee whitener left Kafa (cold coffee stays in Kafa as "hladna"), yogurts and chocolate or powdered milk moved from Ostalo to Jogurt and Mlijeko, and plain waters without a stated type joined "negazirana" (the two "bez okusa" groups became one). Rules are in `scrapers/basket.ts`, new word groups in `src/lib/ostaloTypes.ts`, three tests in `scrapers/test/catalog.test.ts`. Applied to the shared database with `npm run match` (589 products updated, then 69 for water; nothing created or deleted). Teammates must have the new `basket.ts` before running `npm run match`.

31. **Two-level categories merged** (pull requests #25 and #26). Done on Windows. Rules and reasons: [two-level categories](../decisions/category-hierarchy.md).
    - Built: 10 main categories with 47 subcategories in `src/lib/categories.ts`; search shows them in two levels (`src/pages/Search.tsx`, `productsInSubcategory` in `src/lib/products.ts`); Home tiles show the main categories; the "Submit a new product" form lists every subcategory grouped under its main category. The scraper is unchanged.
    - Database: migration `20261218180000_widen_new_category_list.sql` (made with `npx supabase migration new`, then renamed to a later time so it runs after the migration it changes) applied by the user with the Supabase CLI (`db push --remote`, after a dry run that listed only this file).
    - Tests: `npm test` 93/93 (new `src/lib/categories.test.ts`), `test:scrapers` 109 pass and 1 skipped (new `scrapers/test/categories.test.ts` keeps `basket.ts` and the app in step), `typecheck:scrapers`, lint and build pass. The user tested it in the browser, including a new product submitted under Sir.
    - Not done: the scraper collects only the 13 original categories; Sir, Kajmak, meat, fruit and vegetables and the rest have no scraped products yet.

## Milestone M3: ticket 16, Admin price entry (2026-12-18)

32. **Ticket 16 done**, on branch `feature/admin-price-entry`, merged as pull request #27. Done on macOS. Rules and reasons: [Admin price entry](../decisions/admin-price-entry.md).
    - Database: migration `20261218190000_admin_price_entry.sql`. It was made with `npx supabase migration new`, then renamed to a later time so it runs after `20261218180000`. The user applied it with the Supabase CLI (`db push --remote`, after a dry run that listed only this file). It adds two insert policies (`admin` Listings and Prices) and `admin_set_price()`. In `review_submission` and `review_new_product` it changes one line each, so they reuse any hand-made Listing.
    - App: `/admin/price` page (`src/pages/AdminPrice.tsx`) with each Store's current price, `setAdminPrice` in `src/lib/submissions.ts`, an Admin-only route in `src/App.tsx`, and "Set price" links for Admins in search and on the compare screen. No new dependency.
    - Tests: `npm test` 93/93, `test:scrapers` 110/110, typecheck, lint and build pass. The database tests are in the [RLS checklist](../process/rls-checklist.md) (28/28). In the browser, the user checked as Admin, regular User and Guest: entry, correction, grey Stores with online prices, compare, and bad input. All passed.
    - CLI note: `npx supabase` now downloads CLI 3.7.0, which asks for the macOS Keychain password. `npx supabase@3.6.0` worked without it.
    - Data fix, 2026-12-18: submission 14 (Dukat chocolate milk 500 ml, Bingo, 2.05 KM) had been linked to the wrong Product (160, the carton). With the user's approval, one all-or-nothing SQL statement (`npx supabase@3.6.0 db query --remote -f`) set the submission back to pending and deleted its Price (3268) and Listing (9788). The user then rejected it, and entered the price for the right Product (1060, the bottle) with "Set price". Checked read-only afterwards.

## Milestone M3: ticket 20, Admin brands and missing brands (2026-12-19)

33. **Ticket 20 done** in three parts: part 1 (`brands` table) merged as pull request #28, part 2 (Missing brands tab) as #29, part 3 (spellings) as #30. Done on Windows. Rules and reasons: [brands and Admin brand tabs](../decisions/admin-brands.md).
    - Database: migration `20261219144303_add_brands_table.sql` (table `brands`, 72 brands filled from `brands.ts`, Admin-only RLS) and `20261219152223_product_brand_source.sql` (`products.brand_source`: auto, admin or none). Both applied by the user with the Supabase CLI (`db push --remote`, after a dry run that listed only the new file). Part 3 needs no migration.
    - Matcher: `npm run match` reads the brands from the table (`scrapers/lib/brandRows.ts`) and keeps Products whose brand an Admin chose or marked "no brand" (`keepAdminBrands`). Dry run after part 1: 72 brands read, 0 products updated.
    - App: Admin "Missing brands" tab (suggestions, new brand, "No brand, on purpose", filter, "Show more", product picture that enlarges on click) and Admin "Brands" tab (spellings, with the checks in `checkNewSpelling`, and a preview count). No new dependency.
    - Tests: `npm test` 105/105 (new `src/lib/brands.test.ts`), `test:scrapers` 125 pass and 1 skipped, `typecheck:scrapers`, lint and build pass. The user tested both tabs in the browser as Admin: adding a brand (Sante became brand 73), choosing an existing brand, the filter, "Show more", "No brand, on purpose", the duplicate-spelling error, adding a spelling and the enlarged picture.
    - Not yet tried: the Guest and regular-user checks in the [RLS checklist](../process/rls-checklist.md), and a real (not dry) `npm run match` that keeps the chosen brands. Teammates must pull `main` before running `npm run match`.

## Milestone M4: ticket 17, receipt-assisted submission (2026-12-20)

34. **Ticket 17 done** on branch `feature/receipt-submission`, merged as pull request #31. Done on Windows. Rules and reasons: [receipt submissions](../decisions/receipt-submissions.md).
    - Database: migration `20261220152737_receipt_submissions.sql` (table `receipt_submissions`, `price_submissions.receipt_id`, private bucket `receipts`, functions `submit_receipt` and `receipt_photos_to_delete`), applied with the Supabase CLI after a dry run that listed only this file.
    - App: `/submit/receipt` page with separate "Take a photo" (touch devices) and "Choose a photo" buttons, OCR in a Web Worker, a draft that survives visiting other pages, and receipt groups with the photo in the Admin area.
    - Dependencies: `ppu-paddle-ocr` 6.11.0 and `onnxruntime-web` 1.31.1.
    - Moved here from ticket 18: the module that turns receipt text into lines.
    - Tests: `npm test` 138/138, lint and build pass. Both real receipt samples are read correctly. The database rules passed 58 of 58 checks in a throwaway copy. The user tested the whole flow with the real Supabase and reported that everything works.
    - Not confirmed separately: the camera button on a phone, an Amko receipt, and the remaining refusals in the [RLS checklist](../process/rls-checklist.md).

## Milestone M4: ticket 18, Product suggestions for receipt lines (2026-12-20)

35. **Ticket 18 done** on branch `feature/line-product-suggestions`, merged as pull request #32. Done on Windows. Rules and reasons: [receipt suggestions](../decisions/receipt-suggestions.md).
    - App: new `src/lib/receiptSuggestions.ts` (ranking); changed `src/lib/products.ts`, `src/pages/SubmitReceipt.tsx`, `src/components/ReceiptLineCard.tsx`, `src/components/ProductPicker.tsx` and `CLAUDE.md` section 14. No new dependency, no migration.
    - Tests: `npm test` 149/149, `test:scrapers` 126/126, lint and build pass. The receipt samples are tested against made-up Products, because the scraper data of 2026-12-11 has no Snickers, Barni or Patos.
    - The user tested it logged in with a photo of a made-up receipt and reported that everything works. In the first try no suggestions appeared and the page did not say why; the cause was not found. The page now shows "Looking for suggestions…", "Try again" or "No suggestions", and the second try worked.
36. **New product fields filled in from the receipt line**, an improvement of tickets 17 and 18, merged as pull request #33. Done on Windows. Rules and reasons: [receipt suggestions](../decisions/receipt-suggestions.md).
    - App: new `src/lib/receiptNewProduct.ts`; changed `src/components/ReceiptLineCard.tsx` and `src/lib/receiptForm.ts` (`brandUnsure`). No new dependency, no migration.
    - Tests: `npm test` 166/166, `test:scrapers` 126/126, lint and build pass. The user tested it and reported that everything works.

## Milestone M3: ticket 19, receipt aliases (2026-12-20)

37. **Ticket 19 done**, on branch `feature/receipt-aliases`, merged as pull request #34. Done on macOS. Rules and reasons: [receipt aliases](../decisions/receipt-aliases.md).
    - Database: migration `20261220220604_receipt_aliases.sql` (made with `npx supabase@3.6.0 migration new`), applied by the user with the Supabase CLI (`db push --remote`, after a dry run that listed only this file). It adds `price_submissions.receipt_line`, the `receipt_aliases` table with RLS, the trigger `remember_receipt_alias`, and `submit_receipt` with the receipt name (otherwise unchanged).
    - App: `receiptKey`, `aliasProductId` and `suggestWithAlias` in `src/lib/receiptSuggestions.ts`; `loadReceiptAliases` and the receipt name for Admins in `src/lib/submissions.ts`; the line sends `receipt_line` (`src/lib/receiptForm.ts`); `SubmitReceipt.tsx`, `ReceiptLineCard.tsx` and `ProductPicker.tsx` put the remembered Product first with a note; `Admin.tsx` shows "Receipt line: …". No new dependency.
    - Tests: `npm test` 176/176 (10 new), `test:scrapers` 126/126, typecheck, lint and build pass. The database tests are in the [RLS checklist](../process/rls-checklist.md) (20/20). In the browser, the user sent a Bingo receipt, approved the line as an Admin, and scanned it again: the Product came first with the note, and not for another Store. The first alias in the shared database: Bingo, "COKOLADA 50G SNICKERS", Snickers 50 g.

## Search, pictures and sign-up (2026-12-21 to 2026-12-22)

38. **Search order, chocolate grouping and the Submissions tab**, branch `feature/review1`, merged as pull request #36 (2026-12-21). Done on Windows. Rules and reasons: [search order and chocolate grouping](../decisions/search-order-and-grouping.md).
    - App only: new `src/lib/productOrder.ts`; changed `categories.ts`, `products.ts`, `ostaloTypes.ts`, `Search.tsx`, `MySubmissions.tsx` and `AppLayout.tsx`, with tests for the order, `subcategoryOfOstaloType` and the Kakao rule. No migration, no new dependency, scraper unchanged.
    - The user tested it in the browser and reported that it works.
39. **Pictures enlarge in Product matches**, branch `feature/new-scraper-run`, merged as pull request #37 (2026-12-21). `ZoomableImage` has a large size that `MatchReview.tsx` uses, so an Admin can read the package of both sides of a pair. The branch was meant for a new scraper run, but on 2026-12-22 a read-only check showed the shared database still holds the 2026-12-11 scrape.
40. **Sign-up with a username, forgot password and the Profile tab**, branch `feature/fixing-log-in`, merged as pull request #38 (2026-12-22). Done on Windows. Rules and reasons: [accounts and profile](../decisions/accounts-and-profile.md).
    - App only: new pages `ForgotPassword`, `ResetPassword` and `Profile`, components `PasswordField` and `GoogleButton`, and `authMessages.ts` and `displayName.ts`; changed `SignUp`, `Login`, `Home`, `App`, `AppLayout` and `validation.ts`. No migration (the username is in Supabase user metadata), no new dependency.
    - Tests: `npm test` 200/200, `test:scrapers` 125 pass and 1 skipped, lint and build pass. In real Chrome the built pages showed the live messages, the Show buttons, the "Forgot your password?" link and "Link not valid" on `/reset-password` without a link.
    - Not confirmed: the reset email (needs the redirect URL in Supabase) and Google sign-in (needs the Google provider). A profile picture was built and removed at the user's request.

## Barcode and scan (2026-12-22)

41. **Barcodes and the Scan page done**, on branch `feature/barcode-and-scan`, merged as pull request #39 (2026-12-22). Done on Windows. Rules and reasons: [barcodes and the Scan page](../decisions/barcode-and-scan.md).
    - Database: migration `20261222185205_admin_set_barcode.sql` (digits-only rule, unique index and update right on `products.barcode`), applied by the user with the Supabase CLI (`db push --remote`; the list showed only this file) on 2026-12-22.
    - App: Admin tab "Barcodes" (`src/components/ProductBarcodes.tsx`, `src/lib/productBarcode.ts`, `barcodeMessages.ts`); page `/scan` (`src/pages/Scan.tsx`, `barcodeFromText.ts`, `scanPrices.ts`, `getProductByBarcode` in `products.ts`); a "Scan its barcode" link on Search; `?barcode=` fills the new-Product form; `bestOffer` exported from `compare.ts`. No new dependency.
    - Scraper: `keepStoredBarcodes` in `scrapers/lib/products.ts`, used in `scrapers/match.ts`, so `npm run match` keeps a typed barcode. The scraper itself is unchanged; Tropic's GTIN is not scraped, on purpose.
    - Tests: `npm test` 221/221 (21 new), `test:scrapers` 129 pass and 1 skipped (4 new), typecheck, lint and build pass. In real Chrome with a fake local login, a drawn image with a Product's number was read and the Product with its Amko price shown; a photo without a number, an unknown barcode and a wrong check digit gave the right messages; the Admin tab showed the card and checked the number while typing. The user's screenshot shows `/scan` finding "Kafa mljevena 400 g Jubilarna Franck" by its barcode, saved in the Admin tab.
    - Not confirmed: a photo of a real package, on a phone; the refusals and "Remove barcode" in the [RLS checklist](../process/rls-checklist.md); the migration in a throwaway database copy.

## Bosnian interface (2026-12-23)

42. **The app is in Bosnian, with an English option**, on branch `feature/bosnian-language`. Done on macOS. Rules and reasons: [Bosnian by default](../decisions/bosnian-language.md).
    - App only: new `src/i18n/` (`bs.ts`, `en.ts`, `attributes.ts`), `src/lib/translate.ts`, `src/lib/language.ts` and `src/components/LanguageToggle.tsx`; every page and component uses `t()`; `categories.ts` has English names; `listNames.ts` makes "Lista bez imena N" and has `showListName`. No migration, no new dependency, scraper unchanged.
    - The wiki merge-status rule was added at the same time ([branch workflow](../decisions/branch-and-pull-request-workflow.md)), and old entries that said "pull request left to the user" were corrected.
    - Tests: `npm test` 236/236 (new tests for translations, plurals, English category names and list names), `test:scrapers` 130/130, typecheck, lint and build pass.
    - Not confirmed yet: a full click-through of every page in both languages in the browser.

## Konzum removed (2026-12-23)

43. **Konzum removed, Fening has three Stores**, on branch `feature/remove-konzum`. Done on macOS. Rules and reasons: [Konzum removed](../decisions/remove-konzum.md).
    - Database: migration `20261223204039_remove_konzum.sql` (made with `npx supabase@3.6.0 migration new`). Tested in a throwaway PGlite database with every migration: 16/16 checks (Konzum data gone, other Stores untouched, a leftover photo stops it, a second run is harmless).
    - Applied by the user with the Supabase CLI (`db push --remote`, after a dry run) on 2026-12-23. A read-only check afterwards showed only `amko`, `bingo` and `tropic` in `stores`, no Konzum Listings, and the migration in the history.
    - App: `receiptReader.ts` no longer looks for "KONZUM"; the Set price text names no Store; tests use other Stores. No new dependency.
    - Tests: `npm test` 236/236, `test:scrapers` 130/130, typecheck, lint and build pass.

## New colours and mascots (2026-12-24)

44. **New look: colours for both modes, rounded shapes, see-through parts, the mascot and even padding**, on branch `feature/mascots-new-colours`. Done on macOS. Values and reasons: [design system](../decisions/design-system.md).
    - App only: new `src/components/Mascot.tsx`, `public/mascots/` (14 pictures) and `public/logo-wordmark-dark.png`; the colours are in `src/index.css`; the other pages and components changed only in classes and mascots. No migration, no new dependency, scraper unchanged.
    - Two old dark mode mistakes fixed: white text on a light background in the "Approved" label and in the chosen filter on the Admin page.
    - Tests: `npm test` 232/232, lint and build pass. In a real browser, seven pages as a Guest (desktop and phone size, both modes): text contrast passes and nothing scrolls sideways.
    - Not confirmed yet: every page behind the login.

## Barcode scanning rework and Google button removed (2026-12-24)

45. **Barcode scanning reworked**, on branch `feature/barcode-scan-improvement`, merged as pull request #42 (2026-12-24). Done on Windows. Rules and reasons: [barcodes and the Scan page](../decisions/barcode-and-scan.md).
    - App only: the receipt OCR no longer reads barcodes; `barcode-detector` 3.2.6 and `zxing-wasm` 3.1.9 (exact versions, approved by the user) read the bars. New `src/lib/validBarcodes.ts` and `barcodeFromPicture.ts`; `barcodeFromText.ts` and its test deleted. The Scan page has "Take a photo", "Choose a picture", an "A good picture" tips box and a "Type the number" button that shows or hides the box on the same page. No migration.
    - Tests: `npm test` 232/232 (6 new for `validBarcodes`), lint, typecheck and build pass. In real Chrome, a drawn EAN-13 picture was read in about 0.8 s and a big tilted blurred photo in about 1.4 s, both showing the right Product; a picture without a barcode gave the "couldn't find" message; nothing was loaded from a CDN.
    - Not confirmed: photos of real packages, on a phone; the live camera (not built, needs HTTPS).

46. **"Continue with Google" removed and forgot-password confirmed**, on branch `feature/google-configuration-and-scraping`, merged after review. Done on Windows. Rules and reasons: [accounts and the Profile tab](../decisions/accounts-and-profile.md).
    - App only: `GoogleButton.tsx` deleted; the button and the "or with your email" line removed from Login and Sign-up; five messages removed from `bs.ts` and `en.ts`. No migration, no dependency.
    - Supabase settings (set by an organization admin): Site URL and the Redirect URL for `/reset-password`, both on `http://localhost:5173`.
    - Tests: `npm test` 232/232, lint and build pass; real Chrome shows no Google text on /login and /signup and keeps the "Forgot your password?" link. The user tried the whole reset (email, link, new password, login) on 2026-12-24 and it works.
    - Not confirmed: the reset on the real site address (not set up yet).

47. **Receipt prices no longer stay empty after a stray number**, on branch `fix/receipt-stray-number`, merged after review. Done on macOS. Rule: [receipt submissions](../decisions/receipt-submissions.md).
    - Cause: OCR read "X 1,89 1", the whole piece was dropped, and one missing price left every unit price on that receipt empty.
    - Fix in `src/lib/receiptReader.ts`: the price is line total ÷ quantity, always marked "Check the price". No migration, no dependency.
    - Tests: `npm test` 235/235 (3 new, 2 changed to the new rule), `test:scrapers` 130/130, lint and build pass.
    - Not confirmed: a real receipt photo in the browser.

## Admin: search another Product to link (2026-12-24)

48. **The Admin can search for any Product when linking a new Product**, on branch `feature/admin-improvement`, merged after review. Done on Windows. Rules and reasons: [new Product submissions](../decisions/new-product-submissions.md).
    - App only: new `src/components/LinkProductSearch.tsx` and `src/lib/moreLinkCandidates.ts` (with a test); the card in `src/pages/Admin.tsx` shows the search under the five suggestions; four messages in `bs.ts` and `en.ts`. No migration, no dependency. The five suggestions and the ranking are unchanged.
    - Tests: `npm test` 240/240 (5 new, written first), lint, typecheck, Prettier and build pass. In real Chrome with a fake Admin login and a made-up "Dukat" card: the box is there, a search lists Products not among the five, "nothing found" shows its message, and a broad search stops at 8 with the "more" note. Nothing was linked.
    - Not confirmed: a real link made through the search (this writes to the shared database), and the refusal when the Store already has a scraped price.

## Wrong product matches corrected (2026-12-24)

49. **Five wrong matches are separated**, on branch `fix/wrong-product-matches`, merged as pull request #47 after review. Done on macOS. Rule: [product matching](../decisions/scraper-product-matching.md).
    - Now apart: Tak white and semi-cooked rice, Facile medium grain and parboiled rice, Dukat liquid and set yogurt 180 g, Barilla mini pipe and pipe rigate, Barilla mini penne and mini pipe.
    - Cause: one pair was confirmed by name on 2026-12-11, one in the Admin area, and three were linked automatically because the names are equal.
    - Migration `20261224151253_fix_wrong_match_decisions.sql` applied to the shared database, then `npm run match`. `scrapers/mappings/confirmed.json` has the same corrections. No Listing or price was deleted.
    - Tests: the SQL in a throwaway database (exactly 5 pairs changed), `npm test` 240/240, `test:scrapers` 130/130, lint. Read-only check afterwards: all five are apart, and another match dry run changes nothing.
    - Not confirmed: mini penne was compared by name only, because Tropic has no picture.

## Scraper: sweets, snacks and more dairy (2026-12-24)

50. **The scraper now reads sweets and snacks and four more dairy groups**, on branch `feature/scraper-improvement`, merged after review. Done on Windows. Rules and reasons: [two-level categories](../decisions/category-hierarchy.md).
    - New categories in `scrapers/basket.ts`: Čokolada, Bombone i žvake, Keksi i kolači, Slane grickalice, Sir, Pavlaka i vrhnje, Kajmak, Kefir i surutka (sources, name rules, comparison attributes). A category can have several Tropic categories and Amko groups (`asList`; `tropic.ts` and `amko.ts`). The eight ids are marked as scraped in `src/lib/categories.ts`. A few old categories got small exclusions so snacks, toys and drinks do not land in them. No migration, no new dependency.
    - Tests, written first: `scrapers/test/sweets-and-dairy.test.ts` (122 checks in 31 tests, with real Tropic and Amko names). Three old expectations changed on purpose: chocolate with milk in its name, chocolate with rice and candy with yogurt are now chocolate and candy, not "no category". `test:scrapers` 161/161, `npm test` 240/240, typecheck, lint and build pass.
    - Tried on the real shop data before any scrape: all 4,944 Tropic products of the new categories and the Amko groups (see the decision for the results), and the 3,260 products already stored.
    - Run for real by the user on 2026-12-24, after the merge (`scrape:all`, `ingest`, `match`, each after a dry run): Tropic 7,794 listings (4,846 new), Amko 893 (610 new), Bingo 29 unchanged; `match` made 5,434 new Products (8,644 in total), moved no old Listing and left 92 pairs for review (79 new). A read-only check afterwards: 8,668 Products, 85 sold by 2+ Stores; Čokolada 1,309, Keksi 1,280, Slane grickalice 1,013, Bombone 910, Sir 743, Pavlaka i vrhnje 184, Kajmak 45, Kefir 39. All Tropic and Amko listings are marked as checked on 2026-12-24.
    - Not confirmed yet: the new Products on the Compare page, and the 92 pairs in the Admin area ("Product matches").

## Search: sweets as one list (2026-12-24)

51. **Chocolate, candy, biscuits and salty snacks are shown as one list**, on branch `feature/sweets-without-comparion-groups`, merged after review. Done on Windows. Rules and reasons: [search order and grouping](../decisions/search-order-and-grouping.md).
    - App only: the `flatList` flag in `src/lib/categories.ts` (cokolada, bombone, keksi, grickalice) and `src/pages/Search.tsx`, which shows all their Products at once under a count, those sold by more Stores first. Every other subcategory keeps its groups. No migration, no dependency, no scraper change.
    - Tests: the test was written first (`src/lib/categories.test.ts`). `npm test` 242/242, `test:scrapers` 161/161, lint, typecheck and build pass. In real Chrome as a Guest: the four pages show no groups (1,315, 925, 1,295 and 1,021 cards), Sir and Kafa still show theirs; the first Chocolate cards are the ones sold by two Stores.
    - Not confirmed: the page on a phone (about 1,300 cards, the pictures load only when they come into view).

## Brands: bulk import (2026-12-25)

52. **Two commands to add many brands at once**, on branch `feature/brand-import`. Reason: 7,017 Products had no brand after the sweets and dairy scrape, and the Admin screen adds one at a time. Rules and steps: [Brands table and Admin brand tabs](../decisions/admin-brands.md).
    - `npm run brands:suggest` (reads Supabase, writes a CSV for Excel) and `npm run brands:import` (adds the checked rows; `--dry-run` first). New files in `scrapers/` and two lines in `package.json`; no change to `match`, `ingest`, the scrapers or the app.
    - One migration, `20261225110804_scraper_can_write_brands.sql`: the `scrapers/` key may add a brand and change spellings (before, it could only read). Applied by the user after telling the team (`db push --dry-run` first).
    - Tests were written first: 25 new (`npm run test:scrapers` 186/186), typecheck and eslint clean. A real read-only run of `brands:suggest` gave 478 suggested brands found in about 5,480 of the 7,017 names, and `brands:import --dry-run` on that file listed them all without writing.
    - Not done yet: applying the migration, the real import, and `npm run match` afterwards.

## Search: English names for the new groups (2026-12-25)

53. **English group titles for the sweets and dairy categories**, on branch `feature/attribute-names`. The user saw "Kefir and whey surutka · plain" and "Cheese bijeli i svježi" in the English Search page. A read of all 8,670 Products found 35 words of the new categories with no English name; they are in `src/i18n/attributes.ts`. Rules: [Bosnian language and English](../decisions/bosnian-language.md).
    - `groupTitle` moved from `src/lib/products.ts` to `src/lib/groupTitle.ts` (products.ts exports it again), so it can be tested; a value that only repeats the first word of the category is left out. Of the 204 group titles in the database, only the Bombone one and the Kefir ones change, in Bosnian too.
    - Tests first: `src/i18n/attributes.test.ts` and `src/lib/groupTitle.test.ts`. `npm test` 282/282, `tsc -b` and eslint clean. No migration, no scraper change.
    - Left as it is: "Kefir and whey whey" (the Kefir group named "surutka"), and the one Product whose key is only "bombone" now has the same title as the "bombone" group.

## Search: all subcategories as lists (2026-12-25)

54. **Every subcategory is shown as one list, without comparison groups**, on branch `feature/attribute-names` (user's choice). The four sweets subcategories already worked like this (item 51); now Mlijeko, Jogurt, Jaja, Hljeb, Kafa, Sir and all the others do too. "Razno" keeps its groups. Rules: [search order and product lists](../decisions/search-order-and-grouping.md).
    - App only: `flatList` is true for every subcategory in `src/lib/categories.ts` (the `FLAT_LIST` set is gone) and `Search.tsx` takes the small label on each card from the comparison group of the Product. No migration, no scraper change.
    - Test first (`src/lib/categories.test.ts`). `npm test` 283/283, `tsc -b`, eslint and `npm run build` pass. In real Chrome as a Guest: Mlijeko, Jogurt, Jaja, Hljeb, Kafa and Sir show no group rows (about 171, 181, 67, 359, 829 and 750 cards), "Razno" still shows its groups.
    - Not confirmed: how the labels on the cards look, and the pages on a phone (Kafa has about 830 cards).

## Mobile: bottom menu and Admin tabs (2026-12-26)

55. **The bottom menu and the Admin tabs fit on a phone**, on branch `fix/mobile-menu-and-admin-tabs`, merged after review. Done on macOS. Rule: [design system](../decisions/design-system.md).
    - Bottom menu (`AppLayout.tsx`): "Moje predaje" stays on one line, so all icons are at the same height.
    - Admin (`Admin.tsx`): below `sm` (640px) the six tabs are in two columns; before, they made the page wider than the screen. From `sm` up nothing changed.
    - Tests: `npm test` 283/283, lint and build pass. In a browser with a fake Admin login and no data: six screen widths (320 to 1280 px) in BS and EN, no sideways scrolling, all tabs open.
    - Not confirmed: the Admin page with real data on a real phone.
