---
type: Credential
title: Environment variables (names only)
description: Which variables the app expects; values are never stored in Git or in this wiki.
source: [".env.example", "user statement, 2026-12-04"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [env, supabase, security]
---
# Environment variables

| Name | Purpose |
|---|---|
| `VITE_SUPABASE_URL` | Supabase project address |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase publishable (public) key |

- Where: each teammate's own `.env.local` (ignored by Git). Template: `.env.example` (empty values).
- How to get the values: ask a teammate privately. Never commit them or paste them in chat, issues, or this wiki.
- Not used by code yet: the Supabase client is not set up, see [pending tasks](../tasks/pending-tasks.md).
