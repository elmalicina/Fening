---
type: Decision
title: Run migrations with the Supabase CLI
description: Database migrations are applied with npx supabase db push; the database keeps a migration history.
source: ["user approval, 2026-12-11", "ticket 04", "CLAUDE.md section 14"]
verified: 2026-12-11
timestamp: 2026-12-11
tags: [supabase, database, migrations, decision]
---
# Run migrations with the Supabase CLI

- Migrations in `supabase/migrations/` are applied with the Supabase CLI through `npx` (nothing installed globally, not in `package.json`).
- Once per computer: `npx supabase login`, then `npx supabase link --project-ref <ref>` (the ref is the first part of the project URL). The link info goes to `supabase/.temp/`, which Git ignores.
- Each time: `npx supabase migration list --remote`, then `npx supabase db push --remote --dry-run` (check that only the new file is listed), then `npx supabase db push --remote`. Tell the team first.
- The database records which files have run. `20261208000000_create_profiles.sql` was run by hand earlier and was marked as applied on 2026-12-11 (`migration repair`) without running it again; `20261211120000_create_stores_listings_prices.sql` was the first file applied with the CLI.
- Do not run migration files by hand in the SQL Editor anymore: the CLI would not know they ran and would try to run them again.

**Why:** the user approved the CLI on 2026-12-11. It applies only files that have not run yet, and the dry run shows them first, so a file can no longer be run twice by mistake.
