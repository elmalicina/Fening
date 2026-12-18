# 14: Submit a price for an existing Product, plus Admin review

**What to build:** A logged-in User picks an existing Product and a Store and submits a price with the date they saw it. Listings that already have a scraped price cannot be chosen. The submission waits as a Submission item; the User sees its status. An Admin reviews it next to the Product's prices at other Stores and approves or rejects it. Approval adds the Price (creating the Listing if the Store had none); rejection changes nothing public.

**Blocked by:** 03 (Sign up, log in, log out, with roles), 07 (Price-free search, categories and product details)

**Status:** done (pull request #19 merged)

- [ ] A Submission items table exists with status pending, approved or rejected, reviewer and review date
- [ ] Users cannot submit for a Listing that has a scraped price
- [ ] Users see their own submissions and statuses
- [ ] The Admin queue shows the submission and the Product's current prices at other Stores
- [ ] Approve adds a Price with source "submission"; reject changes no public data
- [ ] RLS: Users read only their own submissions; only Admins approve or reject; Users never write Prices directly; checklist rows added
- [ ] Manual test checklist included in the pull request
