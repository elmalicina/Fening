---
type: Reference
title: Tech stack and current state
description: Approved technologies and what is actually installed today.
source: ["CLAUDE.md section 9", "package.json", "vite.config.ts"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [stack, status]
---
# Tech stack and current state

The approved stack is listed in `CLAUDE.md` (section 9). Do not add technologies without discussing them first.

Installed and working: React, TypeScript, Vite, Tailwind CSS, ESLint (versions in `package.json`).

Not done yet: the Supabase client (the `@supabase/supabase-js` package is not installed), tests, and any real app code. `src/App.tsx` is still the Vite starter page.

Python is **not** part of the app. It is used only to validate this wiki, see [wiki maintenance](../process/wiki-maintenance.md).
