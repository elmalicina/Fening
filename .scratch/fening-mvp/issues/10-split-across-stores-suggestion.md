# 10: Split-across-Stores suggestion (cut first if behind)

**What to build:** Below the comparison, the shopper sees how much they could save by buying each item at the Store where it is cheapest, and which items to buy where, compared with the cheapest complete Store.

**Blocked by:** 09 (Compare a list across Stores)

**Status:** done (pull request #16 merged)

- [x] The price comparison module also returns the split suggestion (items per Store, total, saving)
- [x] Items no Store sells are listed as unavailable, never counted as 0
- [x] No suggestion is shown when splitting saves nothing
- [x] `node:test` covers the saving, ties and items missing everywhere
- [ ] Manual test checklist included in the pull request
