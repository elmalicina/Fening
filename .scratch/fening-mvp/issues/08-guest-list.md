# 08: Guest list

**What to build:** A Guest adds an exact Product from search or product details to a temporary shopping list, changes quantities and removes items. The list survives a page refresh because it is stored in the browser, not in the database.

**Blocked by:** 07 (Price-free search, categories and product details)

**Status:** done (pull request #12 merged)

- [ ] "Add to list" adds the exact Product with quantity 1, or increases the quantity if already there
- [ ] Quantity can be changed and an item removed
- [ ] The list survives a page refresh
- [ ] The list shows Product name, brand, size, variant and quantity, and no prices
- [ ] Nothing about the Guest list is stored in Supabase
- [ ] Manual test checklist included in the pull request
