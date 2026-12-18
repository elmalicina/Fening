# 09: Compare a list across Stores

**What to build:** From a list, the shopper presses Compare and sees one breakdown per Store: each item with quantity, unit price and subtotal, the total, missing items, each price's age and a "may be outdated" label after 7 days, and the Store's last verification date. Complete Stores come first ranked by total with the cheapest marked; incomplete Stores follow ranked by total with "N items missing". "Compare this product" opens the same screen for one Product.

**Blocked by:** 08 (Guest list)

**Status:** done (pull request #14 merged)

- [ ] A pure price comparison module takes list items, current Prices, Stores, today's date and the outdated limit, and returns breakdowns and ranking
- [ ] Missing prices are never counted as 0; selected Products are never substituted
- [ ] Active sale prices are used
- [ ] The 7-day outdated limit is one setting
- [ ] A Store's verification date is the oldest item date in its breakdown
- [ ] "Compare this product" reuses the same module and screen
- [ ] `node:test` covers ranking, completeness, quantities and subtotals, sales, the 7-day boundary, verification date, a single item and an empty list
- [ ] Manual test checklist included in the pull request
