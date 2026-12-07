---
type: Reference
title: Tech stack and current state
description: Approved technologies and what is actually installed today.
source: ["CLAUDE.md section 9", "package.json", "vite.config.ts"]
verified: 2026-12-04
timestamp: 2026-12-07
tags: [stack, status]
---
# Tech stack and current state

The approved stack is listed in `CLAUDE.md` (section 9). Do not add technologies without discussing them first. Approved additions for the MVP (Playwright, React Router, Tesseract.js): see [stack additions](../decisions/stack-additions.md).

Installed and working: React, TypeScript, Vite, Tailwind CSS, ESLint (versions in `package.json`).

Supabase: `@supabase/supabase-js` and one shared client (`src/lib/supabase.ts`) are set up and the connection is verified. No tables or authentication yet.

Not done yet: tests and any real app code. `src/App.tsx` is still the Vite starter page.

Python is **not** part of the app. It is used only to validate this wiki, see [wiki maintenance](../process/wiki-maintenance.md).
