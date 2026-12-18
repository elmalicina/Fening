# 11: Named lists for Users

**What to build:** A logged-in User creates several named shopping lists, renames and deletes them, adds exact Products with quantities, and compares any of them. Lists are saved to the account and visible on any device, but only to their owner.

**Blocked by:** 03 (Sign up, log in, log out, with roles), 08 (Guest list)

**Status:** done (pull request #17 merged)

- [ ] Tables exist for shopping lists and list items (exact Product and quantity)
- [ ] A User can create, rename and delete lists, and add, change and remove items
- [ ] Compare works for a saved list (uses ticket 09's screen once it exists)
- [ ] RLS: a User reads and writes only their own lists; Guests read none; checklist rows added
- [ ] Manual test checklist included in the pull request
