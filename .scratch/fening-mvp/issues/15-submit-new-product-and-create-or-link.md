# 15: Submit a new Product, plus Admin create-or-link

**What to build:** When a Product is not in Fening, a User submits it with Store, category, brand, name, package size and unit, price, date and an optional barcode from the package. When approving, the Admin either creates a new Product or links the submission to an existing one, so duplicates are avoided. Approval creates the Listing and the Price.

**Blocked by:** 14 (Submit a price for an existing Product, plus Admin review)

**Status:** done on branch `feature/submit-new-product` (tested on 2026-12-18; commit and pull request are up to the user)

- [x] The new-Product form requires Store, category, brand, name, size and unit, price and date; barcode is optional and checked for a valid check digit
- [x] The Admin sees likely existing Products to link to before creating a new one
- [x] Approve-as-new creates Product, Listing and Price; approve-as-link creates Listing and Price for the chosen Product
- [x] Reject changes no public data
- [ ] Manual test checklist included in the pull request
