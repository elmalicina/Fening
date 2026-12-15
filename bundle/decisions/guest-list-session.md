---
type: Decision
title: The Guest list lasts one session
description: The Guest list is kept in sessionStorage and deleted when the tab closes; Guests are told to log in to keep a list.
source: ["user choice during ticket 11, 2026-12-15", "src/lib/guestList.ts", "src/pages/GuestList.tsx"]
verified: 2026-12-15
timestamp: 2026-12-15
tags: [guest-list, frontend, decision]
---
# The Guest list lasts one session

- The Guest list is kept in the browser's `sessionStorage` (key `fening.guestList.v1`), not `localStorage`. It survives a page refresh and is deleted when the tab or window is closed.
- Each tab has its own Guest list, so the "tabs stay in step" code from ticket 08 was removed.
- A copy left in `localStorage` from before is deleted the first time the list loads.
- When the list has items, the page says it will be deleted when the tab closes and offers Log in and Sign up. Guests also see "New list" and "Rename"; both open a sign-in window.
- Logged-in Users get named lists in Supabase instead ([MVP requirements](../project/requirements.md)).

**Why:** the user wanted a Guest's list to end with their session, and Guests to be told that logging in keeps it. The user chose "until the tab closes" over a time limit (for example 24 hours in `localStorage`), because it is simpler and matches what a session means to most people.

**Open:** after login, the Guest list is not yet copied into a named list; that is ticket 12. It stays in the tab until the tab is closed.
