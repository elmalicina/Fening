---
type: Process
title: RLS checklist
description: One row per table, showing who can read and write it and how that was tested by hand.
source: ["ticket 03", "supabase/migrations/20261208000000_create_profiles.sql"]
verified: 2026-12-10
timestamp: 2026-12-10
tags: [rls, supabase, security, checklist]
---
# RLS checklist

Row Level Security (RLS) decides which rows each user may see or change. Every new table gets a row here in the same ticket that creates it. Mark "Tested" only after trying it by hand.

| Table | RLS on | Read | Write | Tested |
|---|---|---|---|---|
| `profiles` | yes | A logged-in user reads only their own row. Guests read nothing. | Nobody from the app. Admin is set in the database. | Yes, all four checks below, by hand, 2026-12-10 |

## How to test `profiles`
1. Logged out, reading `profiles` returns no rows or a permission error.
2. Logged in as user A, reading `profiles` returns only A's row, never B's.
3. As a regular user, trying to update your own `role` to `admin` fails.
4. A new sign-up gets a profile with role `user`.

## Known choices
- Sign-up says when an email already has an account. This lets anyone check whether an email is registered (accepted for the MVP).
- The password rules are checked in the browser only. Supabase's own password settings are separate.
