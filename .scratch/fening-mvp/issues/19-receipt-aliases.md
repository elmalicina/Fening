# 19: Receipt aliases (cut first if behind)

**What to build:** When an Admin approves a receipt line linked to a Product, Fening remembers that Store's receipt name for that Product. The next time any User scans a receipt from that Store with the same name, that Product is suggested first.

**Blocked by:** 18 (Product suggestions for receipt lines)

**Status:** ready-for-agent

- [ ] A Receipt alias table exists (Store, normalised receipt name, Product)
- [ ] Only Admin approval creates an alias; a User's unapproved choice never does
- [ ] A matching alias is ranked first in suggestions
- [ ] `node:test` covers alias-first ranking and that the alias is per Store
- [ ] RLS: everyone may read aliases; only approval writes them; checklist rows added
