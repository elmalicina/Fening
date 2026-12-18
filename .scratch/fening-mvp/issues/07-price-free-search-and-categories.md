# 07: Price-free search, categories and product details

**What to build:** A Guest searches for "mlijeko" (or "cokolada", or a brand such as "Meggle") or browses a category and sees matching Products grouped by Comparison group, each with name, brand, package size and variant, and no prices. Opening a Product shows its details. Listings without a Product are not shown.

**Blocked by:** 03 (Sign up, log in, log out, with roles), 05 (Matching into Supabase)

**Status:** done without the product details page (pull requests #10 and #11 merged)

- [ ] Search finds Products by general name or brand
- [ ] Search ignores diacritics (č, ć, š, ž, đ) in both query and names
- [ ] Category browsing lists Products of a category
- [ ] Results are grouped by Comparison group and show name, brand, size and variant
- [ ] No price appears anywhere in search, browse or product details
- [ ] Unmatched Listings never appear
- [ ] Works for Guests without logging in; mobile-first layout
- [ ] Manual test checklist included in the pull request
