# 12: Save the Guest list after login (cut first if behind)

**What to build:** A Guest with items in the temporary list who signs up or logs in is offered "Save this list as…". Saving creates a named list with the same Products and quantities and clears the temporary list.

**Blocked by:** 11 (Named lists for Users)

**Status:** done (tested by hand on 2026-12-17; commit and pull request from branch `feature/save-guest-list` are up to the user)

- [x] The offer appears only when the temporary list has items
- [x] Saving creates a named list with identical items and quantities
- [x] Declining keeps nothing in the account and clears or keeps the temporary list as the user chooses
- [ ] Manual test checklist included in the pull request

## Manual test checklist (copy into the pull request)

Done on 2026-12-17: the user tested in the browser and reported that everything works.

- As a guest with an empty list, log in: no window appears.
- As a guest, add 2-3 products, change one quantity, log in: the window appears.
- Save: the new list has the same products, quantities and order.
- After saving, log out and open "List": the temporary list is empty.
- "Not now", change pages and refresh: the window stays closed.
- On "My lists", "Save it…" opens the window again.
- "Delete the temporary list": no list is created and the reminder is gone.
- Empty name and Save: "List name is required."
- Sign up, confirm the email, look at the original tab: the window appears.
- Phone width and dark mode.
