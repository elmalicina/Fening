---
type: Decision
title: Supabase client uses the publishable key only
description: One shared client, a pinned supabase-js, and a connection check that never prints keys.
source: ["src/lib/supabase.ts", "scripts/check-supabase.mjs", "package.json", "https://supabase.com/docs/guides/getting-started/api-keys"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [supabase, security]
---
# Supabase client

- One client in `src/lib/supabase.ts`; import `supabase` from it. `@supabase/supabase-js` is pinned to an exact version.
- Only the **publishable** key is used (safe in the browser). A secret or `service_role` key must never be in frontend code or `.env.local`; the check script refuses them.
- `npm run check:supabase` asks the Auth health endpoint with the real key and with a fake key, so a pass proves both URL and key. It prints only OK or FAILED.
- Variable names: see [environment variables](../process/environment-variables.md).
- Not done on purpose: tables, authentication, RLS. They need approved requirements first.
