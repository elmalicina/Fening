## Problem Statement

Grocery prices in Bosnia and Herzegovina differ between supermarkets, but a shopper cannot easily tell which supermarket is cheapest for the exact products they buy. Supermarket websites show only some products, use different names for the same item, and rarely publish prices for everything on the shelf. Existing price sites list individual prices or promotions, but do not price a whole personal shopping list across supermarkets while respecting the exact brand, size and variant the shopper wants.

## Solution

Fening is a local, non-commercial web app (university project) where a shopper builds a shopping list of **exact Products** without being influenced by prices, then sees a full price breakdown of that list at every **Store** (Bingo, Amko, Tropic, Konzum), with the cheapest complete Store clearly marked.

Prices come from three sources: scrapers run by hand by the team, Admins, and **Price submissions** from logged-in Users. A submission can optionally be pre-filled from a receipt photo read in the browser. Nothing a User submits reaches the public data until an Admin approves it. Products from different Stores are linked automatically where confident, and by an Admin where not.

## User Stories

### Finding products (Guest and User)

1. As a Guest, I want to search for a product by a general name such as "mlijeko", so that I can see which brands and variants exist.
2. As a Guest, I want to search by a brand name such as "Meggle", so that I can find that brand's products quickly.
3. As a Guest, I want search to work without typing č, ć, š, ž or đ, so that "cokolada" finds "čokolada".
4. As a Guest, I want to browse products by category, so that I can explore without knowing exact names.
5. As a Guest, I want each result to show name, brand, package size and variant (for example fat %), so that I can tell similar products apart.
6. As a Guest, I want similar products grouped together in the results, so that I can compare brands of the same kind of item.
7. As a Guest, I want no prices shown while I choose products, so that I pick what I actually want, not what looks cheap.
8. As a Guest, I want to open a product's details, so that I can check its attributes before adding it.
9. As a Guest, I want products that are not yet linked to a Product to be hidden from search, so that I never pick an unclear item.

### Building a list

10. As a Guest, I want to add an exact Product to a temporary list, so that I can compare prices without an account.
11. As a Guest, I want my temporary list to survive a page refresh, so that I do not lose my work.
12. As a Guest or User, I want to set and change the quantity of each item, so that totals match what I will buy.
13. As a Guest or User, I want to remove an item from my list, so that the list stays correct.
14. As a User, I want to create several named shopping lists such as "Weekly" and "Party", so that I can keep separate plans.
15. As a User, I want to rename and delete my lists, so that I can keep them tidy.
16. As a User, I want my lists saved to my account, so that I see them again on another device.
17. As a Guest who signs up or logs in, I want to save my temporary list as a named list, so that I do not have to rebuild it.
18. As a User, I want nobody else to see my lists, so that my shopping stays private.

### Comparing prices

19. As a Guest or User, I want to compare my whole list across all Stores, so that I know where shopping is cheapest.
20. As a shopper, I want a separate breakdown per Store, so that I see exactly what makes up each total.
21. As a shopper, I want each breakdown to show each item, its quantity, unit price and subtotal, so that I can check the maths.
22. As a shopper, I want each Store's total, so that I can compare Stores at a glance.
23. As a shopper, I want Stores that have every item ranked first by total, with the cheapest clearly marked, so that the best full option is obvious.
24. As a shopper, I want Stores missing items listed after the complete ones, ranked by total, with "N items missing", so that an incomplete list never looks cheaper than it is.
25. As a shopper, I want missing items named in each breakdown, so that I know what I would have to buy elsewhere.
26. As a shopper, I want a missing price never to count as 0, so that totals are honest.
27. As a shopper, I want my chosen Product never to be swapped for another brand, size or variant, so that the comparison respects my choice.
28. As a shopper, I want to see how old each price is ("checked 2 days ago"), so that I can judge how far to trust it.
29. As a shopper, I want prices older than 7 days marked "may be outdated", so that I am warned about stale data.
30. As a shopper, I want each Store's breakdown to show its last price verification date, so that I know how fresh that Store's data is.
31. As a shopper, I want a suggestion showing how much I could save by splitting my list across Stores, so that I can decide whether visiting two shops is worth it.
32. As a Guest or User, I want a "Compare this product" button on a product, so that I can check one item's prices quickly using the same comparison screen.
33. As a shopper, I want sale prices used when a Store has an active sale, so that the total reflects what I would pay.

### Accounts and roles

34. As a visitor, I want to sign up with email and password, so that I can save lists and submit prices.
35. As a User, I want to log in and log out, so that my account is protected.
36. As a Guest, I want to use search and comparison without an account, so that I can try Fening immediately.
37. As the team, we want to make a User an Admin directly in the database, so that no public screen can grant Admin rights.

### Submitting prices (User)

38. As a User, I want to submit a price for an existing Product at a Store by entering only price and date, so that missing prices get filled quickly.
39. As a User, I want to submit a Product that is not in Fening yet, with Store, category, brand, name, package size and unit, price, date and an optional barcode, so that the catalogue grows.
40. As a User, I want to type the barcode printed on the package, so that the new Product can be matched exactly.
41. As a User, I want to be prevented from submitting a price for a Listing that already has a scraped online price, so that I do not waste effort.
42. As a User, I want to see the status of my submissions (pending, approved, rejected), so that I know what happened.
43. As a User, I want a submission never to change public prices until an Admin approves it, so that the data stays trustworthy.

### Receipt-assisted submissions (User)

44. As a User, I want to optionally take or upload a photo of a receipt, so that I do not have to type everything.
45. As a User, I want to be reminded to cover card numbers before taking the photo, so that my private data is protected.
46. As a User, I want the app to read the Store, date, product names, quantities, unit prices and line totals from the receipt where possible, so that the form is pre-filled.
47. As a User, I want to see every line the app read and tick only the ones I want to submit, so that I control what is sent.
48. As a User, I want to correct any wrong or missing value, so that OCR mistakes do not reach the Admin.
49. As a User, I want lines the app could not read clearly to be marked as uncertain instead of guessed, so that I know what to check.
50. As a User, I want the app to suggest the most likely Products for a short receipt name such as "MLIJ.DUK.2,8%1L", so that I do not have to search for every line.
51. As a User, I want a receipt name that was approved before to be suggested first, so that repeated receipts get faster.
52. As a User, I want to search manually or choose "new Product" when no suggestion fits, so that I am never stuck.
53. As a User, I want each ticked line to become its own submission item, so that one wrong line does not block the others.
54. As a User, I want to type everything by hand if OCR fails completely, so that I can still submit.
55. As a User, I want my receipt image visible only to me and Admins, so that my purchases stay private.

### Reviewing (Admin)

56. As an Admin, I want a list of pending submission items, so that I can work through them.
57. As an Admin, I want to see the receipt image next to a submission item when one exists, so that I can check the evidence.
58. As an Admin, I want to see the same Product's prices at other Stores next to a submission, so that obviously wrong numbers stand out.
59. As an Admin, I want to approve or reject each submission item separately, so that good lines are not lost because of bad ones.
60. As an Admin, when approving a new Product, I want to either create it or link it to an existing Product, so that duplicates are avoided.
61. As an Admin, I want an approved receipt line to remember its receipt name for that Store, so that future suggestions improve.
62. As an Admin, I want a rejected item never to change public data, so that mistakes have no effect.
63. As an Admin, I want a receipt image deleted automatically once every item on it is decided, so that we keep no more personal data than needed.
64. As an Admin, I want a queue of uncertain Listing pairs found by the matcher, so that I can decide whether they are the same Product.
65. As an Admin, I want to confirm or reject a pair, so that the decision is stored and reused by later scraper runs.
66. As an Admin, I want to enter or correct prices for Stores without a working scraper (such as Konzum), so that every Store has data.

### Scraper and data (developer)

67. As a developer, I want each scraper run to store every scraped Listing in Supabase before matching, so that no data is lost if matching is unsure.
68. As a developer, I want matching to run as a separate step after ingest, so that matching can be re-run or fixed without re-scraping.
69. As a developer, I want confident matches (confirmed decision, barcode, exact name, fuzzy name of 0.90 or more) linked automatically, so that the Admin only sees unclear cases.
70. As a developer, I want pairs scoring 0.70 to 0.90 sent to the Admin review queue, so that uncertain matches are never linked silently.
71. As a developer, I want Admin match decisions read from Supabase at the start of each run, so that decided pairs are never asked again.
72. As a developer, I want the existing confirmed matches imported once, so that earlier review work is kept.
73. As a developer, I want a new price row saved only when price, regular price or sale status changes, so that history stays small but complete.
74. As a developer, I want each Listing's "last checked" date updated on every run, so that freshness is shown correctly.
75. As a developer, I want Listings and price history never deleted because of a matching decision, so that history survives corrections.
76. As a developer, I want each Store's scraper switchable on and off, so that a source can be disabled when its terms forbid scraping.
77. As a developer, I want the scraper's secret database key read only from a local, git-ignored environment file, so that it never leaks.
78. As a team member, I want each source's terms of use, robots.txt and permission status recorded with a date before its scraper is enabled, so that we scrape responsibly.

## Implementation Decisions

**Architecture**
- Supabase is the single source of truth: Postgres with Row Level Security, Auth (email and password) and Storage.
- The React app (Vite, TypeScript, Tailwind CSS, mobile-first, English interface) talks to Supabase only with the publishable key, through the existing shared client.
- The scraper stays a separate Node.js tool run by hand on a team laptop. It writes to Supabase with the secret key from a local environment file. Playwright is used only there.
- Screens are connected with React Router. Admin-only screens are guarded by the user's role.
- No hosting, no server-side jobs, no paid services. The app runs locally.

**Modules (deep modules, tested at their public interface)**
1. **Price comparison**: a pure module. Input: shopping-list items (exact Product, quantity), current Prices per Listing (price, regular price, sale flag and end date, last checked), the list of Stores, today's date and the "outdated after" setting (7 days). Output: one breakdown per Store (items with unit price and subtotal, missing items, total, completeness, freshness per item, Store verification date), the ranking (complete Stores by total, then incomplete by total, cheapest complete marked) and the split suggestion. Used by both the full list comparison and "Compare this product".
2. **Receipt reading**: a pure module. Input: OCR text, known Products, Receipt aliases for the Store. Output: receipt header guesses (Store, date), receipt lines (name, quantity, unit price, line total, uncertainty flags) and ranked Product suggestions per line. Reuses the scraper's name normalisation and similarity logic.
3. **Scraper ingest and matching**: the existing catalog-building and matching logic, extended with: reading Admin decisions as input, deciding whether a new Price row is needed, and producing review pairs. A thin layer writes the result to Supabase.
4. **OCR adapter**: thin wrapper around PaddleOCR in the browser (`ppu-paddle-ocr`, PP-OCRv6 small model). Returns plain text and is not unit tested.
5. **Guest list storage**: browser sessionStorage for one temporary list, deleted when the tab closes (changed in ticket 11, see `bundle/decisions/guest-list-session.md`); converted into a named list after login (ticket 12).

**Domain and schema (table-level, no SQL yet)**
- **Store**: a supermarket company (never a physical shop), with a scraper on/off switch.
- **Product**: exact item with brand, name, category, comparison group, package size, variant attributes and optional barcode.
- **Listing**: one Product as one Store sells it: Store, the shop's product id, original name, attributes, optional barcode, "last checked" date. Its Product may be empty (unmatched). Unique per Store and shop product id.
- **Price**: belongs to a Listing: price, regular price, on sale, sale end date, source (scraper, admin, submission), observed date. Appended only on change.
- **Match decision**: confirmed or rejected pair of Listings, with who decided and when.
- **Match review item**: uncertain pair with its score, pending an Admin.
- **Receipt submission**: User, Store, receipt date, private image path (cleared when the image is deleted).
- **Submission item**: optional Receipt submission, existing Product or new-Product fields, Store, quantity, unit price, line total, OCR text, status (pending, approved, rejected), reviewer and review date.
- **Receipt alias**: Store plus normalised receipt name, linked to a Product. Created only on approval.
- **Shopping list** and **list item**: list owned by one User with a name; item is an exact Product with a quantity.
- **Profile**: one per User, with role (user or admin).

**Rules**
- A scraped Price wins for its Listing; submissions are allowed only for Listings without a scraped price, or for new Products.
- Approval is the only way a submission changes public data. Approving a new Product either creates it or links it to an existing one; approving any receipt line also stores a Receipt alias.
- A receipt image is deleted once all its submission items are decided.
- Missing prices never count as 0; selected Products are never substituted.
- Access: everyone reads Stores, Products, matched Listings and Prices; shopping lists are readable and writable only by their owner; submissions and receipt images are readable by their submitter and Admins; only Admins approve submissions, resolve match reviews and enter prices; the Admin role is set directly in the database.

**Milestones**
- M1: tables and RLS, receipt bucket, login and roles, scraper ingest and matching into Supabase, OCR spike with 10 real receipts.
- M2: React Router, price-free search and categories, product details, Guest list, named lists with quantities.
- M3: comparison screen, "Compare this product", manual submissions, Admin review screens.
- M4: receipt flow end to end, tests, polish.
- Cut first if behind: split suggestion, several named lists (fall back to one), saving the Guest list after login, Receipt aliases.

## Testing Decisions

- A good test calls a module's public interface with plain data and checks the result. It does not look inside the module, does not need Supabase, a browser or the network, and keeps working if the internals are rewritten.
- Test runner: the built-in `node:test`, the same as the scraper's existing offline tests and their small fixture files.
- **Price comparison** tests: complete vs incomplete ranking, cheapest marking, missing items never counted as 0, quantities and subtotals, sale prices, the 7-day outdated rule at its boundary, the Store verification date, split suggestion, a single-item comparison, an empty list.
- **Receipt reading** tests: sample OCR texts collected in the M1 spike as fixtures; line splitting, number parsing with comma decimals, uncertain lines flagged rather than guessed, alias suggested first, suggestions for abbreviated names, lines for Listings that already have a scraped price.
- **Scraper ingest and matching** tests: extend the existing tests; unmatched Listings kept, Admin decisions applied and never re-queued, new Price row only on a change, unchanged prices only update "last checked".
- Not automated: screens, login and RLS. Each pull request includes a manual checklist. A written RLS checklist covers at least: a Guest cannot read any shopping list; a User cannot read another User's lists, submissions or receipt images; a User cannot approve submissions or resolve match reviews; a User cannot change Prices directly; an Admin can do all of these.

## Out of Scope

- Personal expense tracking, purchase history and spending analytics (receipts are used only for submissions).
- Physical shop locations and per-shop prices.
- "Any brand" list items and automatic substitution.
- In-shop vs online price as separate prices; price history charts.
- Google login, installable app (PWA), languages other than English.
- Public hosting, scheduled or server-side scraping, cloud OCR or paid services.
- Scraping any source whose terms forbid it or whose status is unclear.

## Further Notes

- The scraper is on `main` (pull request #2, merged 2026-12-05). It still writes only local JSON; connecting it to Supabase is tickets 04 and 05.
- Konzum has no known website for prices; it relies on Admin and User prices until one is found.
- The terms of use and robots.txt of eshop.tropic.ba, amkoshop.ba and bingotuzla.ba are not yet checked; each scraper stays disabled until they are.
- A Store's last verification date is assumed to be the oldest item date in its breakdown; to confirm.
- OCR quality on real receipts is unknown until the M1 spike; the manual path always works.
- Work split between Elma, Ajša and Merjem is still to be decided.
- Full decision record: the project wiki entry "MVP requirements" and the decisions it links.
