---
type: Decision
title: Stack additions for the MVP
description: Playwright, React Router and Tesseract.js join the approved stack; nothing else.
source: ["team decisions, 2026-12-07", "CLAUDE.md section 9"]
verified: 2026-12-07
timestamp: 2026-12-07
tags: [stack, dependencies, decision]
---
# Stack additions

| Library | Used for | Why this one |
|---|---|---|
| Playwright | Scraper: loading Amko and Bingo pages that need a browser | Already used by the scraper; runs on the laptop only |
| React Router | Moving between app screens | Real page addresses, Back button, Admin-only pages; most beginner material |
| Tesseract.js | Reading receipt photos (OCR) | Free, runs in the browser, no server or API key |

Playwright is installed (devDependency, used only by the scraper). React Router and Tesseract.js are not installed yet. Rejected: Supabase Edge Functions for the scraper (cannot start a browser), cloud OCR services (accounts, keys, images sent to a third party), an i18n library (English only), Vitest (`node:test` is enough).
