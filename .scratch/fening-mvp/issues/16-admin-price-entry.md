# 16: Admin price entry

**What to build:** An Admin enters or corrects a price directly for a Product at a Store that has no working scraper (for example Konzum), without going through the submission queue. The price appears in comparisons right away.

**Blocked by:** 14 (Submit a price for an existing Product, plus Admin review)

**Status:** done (merged, #27)

- [ ] Only Admins can enter prices directly
- [ ] Entry is refused for Listings that have a scraped price
- [ ] The Price is saved with source "admin"; a Listing is created if the Store had none
- [ ] Manual test checklist included in the pull request
