# 13: Admin match review screen

**What to build:** An Admin opens the match review queue, sees each uncertain pair of Listings side by side (Store, original name, size, brand, score) and confirms or rejects it. The decision is stored and used by the next scraper run, so the pair is never asked again.

**Blocked by:** 03 (Sign up, log in, log out, with roles), 05 (Matching into Supabase)

**Status:** done (pull request #22 merged)

- [ ] Only Admins can open the screen
- [ ] Each pending pair shows both Listings' details and the score
- [ ] Confirm links both Listings to the same Product; reject keeps them apart
- [ ] The decision is stored as a Match decision with who decided and when
- [ ] The next matching run respects the decision and does not re-queue the pair
- [ ] Manual test checklist included in the pull request
