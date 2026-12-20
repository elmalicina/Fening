---
type: Reference
title: Tech stack and current state
description: Approved technologies and what is actually installed today.
source: ["CLAUDE.md section 9", "package.json", "vite.config.ts"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [stack, status]
---
# Tech stack and current state

The approved stack is listed in `CLAUDE.md` (section 9). Do not add technologies without discussing them first. Approved additions for the MVP (Playwright, React Router, PaddleOCR): see [stack additions](../decisions/stack-additions.md).

Installed and working: React, TypeScript, Vite, Tailwind CSS, ESLint (versions in `package.json`).

Supabase: `@supabase/supabase-js` and one shared client (`src/lib/supabase.ts`) are set up. Login, the tables and a private Storage bucket for receipts are in use; database changes are in `supabase/migrations/`.

Scraper (`scrapers/`, separate from the app): TypeScript run directly by Node 22.18+/23.6+, `playwright` (devDependency, Chromium for Amko and Bingo), tests with the built-in `node:test`. No other new dependencies. See [the decision](../decisions/scraper-product-matching.md).

React Router is installed, and since ticket 17 also PaddleOCR (`ppu-paddle-ocr` with `onnxruntime-web`), see [OCR engine](../decisions/ocr-engine.md).

App tests use `node:test` (`npm test`) and cover the logic in `src/lib/`; screens are checked by hand.

Python is **not** part of the app. It is used only to validate this wiki and in throwaway OCR tests (`spikes/paddleOCR.py`, `spikes/ocr-paddle/serve.py`); the app's OCR runs in JavaScript, see [wiki maintenance](../process/wiki-maintenance.md).
