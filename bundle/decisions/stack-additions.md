---
type: Decision
title: Stack additions for the MVP
description: Playwright, React Router and PaddleOCR (ppu-paddle-ocr) join the approved stack; nothing else.
source: ["team decisions, 2026-12-07", "OCR engine decision, 2026-12-12", "CLAUDE.md section 9"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [stack, dependencies, decision]
---
# Stack additions

| Library | Used for | Why this one |
|---|---|---|
| Playwright | Scraper: loading Amko and Bingo pages that need a browser | Already used by the scraper; runs on the laptop only |
| React Router | Moving between app screens | Real page addresses, Back button, Admin-only pages; most beginner material |
| PaddleOCR (`ppu-paddle-ocr`, ONNX Runtime Web) | Reading receipt photos (OCR) | Free, runs in the browser, no server or API key; read receipts far better than Tesseract.js ([OCR engine](ocr-engine.md)) |

Playwright is installed (devDependency, used only by the scraper). React Router is installed. `ppu-paddle-ocr` and `onnxruntime-web` (the engine it runs on) are installed since ticket 17, both with exact versions in `package.json`. Rejected: Tesseract.js (replaced 2026-12-12), Supabase Edge Functions for the scraper (cannot start a browser), cloud OCR services (accounts, keys, images sent to a third party), an i18n library (English only), Vitest (`node:test` is enough).
