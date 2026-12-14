---
type: Process
title: Cross-platform status (Windows and macOS)
description: Review result for two Windows users and one macOS user; macOS verified on 2026-12-14 except the live scraper steps.
source: ["README.md", "scripts/setup-skills.mjs", "package.json", "user request, 2026-12-04", "macOS environment check, 2026-12-14"]
verified: 2026-12-14
timestamp: 2026-12-14
tags: [onboarding, windows, macos]
---
# Cross-platform status

Team: two Windows users, one macOS user. Instructions for both are in `README.md` (install table, `.env.local`, GitHub CLI, wiki validation, troubleshooting). Not repeated here.

**Review result (2026-12-04):**
- No OS-specific dependencies. Scripts are Node (`.mjs`); the only OS branch is in `scripts/setup-skills.mjs` (Windows junction, macOS/Linux relative symlink).
- Node must be 20.19+ or 22.12+ (Vite requirement). Python is optional and only for wiki validation.
- Tested on Windows (Node 26) and on macOS (Node 26.14, Python 3.15, 2026-12-14).
- No `.gitattributes` exists, so line endings follow each person's Git settings (Windows shows LF/CRLF warnings). Harmless so far; a `.gitattributes` could be proposed later if it causes noise.

**macOS result (2026-12-14):** steps 1 to 8 pass. The repository was cloned earlier; the symlink, `setup:skills` (43 skills, nothing overwritten), `check:supabase`, lint, build, `dev`, `gh` (write access) and the wiki validator (PASS) were checked, and Claude Code lists the skills. No README step was wrong. Step 9: `test:scrapers` passes (103/103); `npx playwright install chromium` and `scrape:build` were not run, by the user's choice.

**macOS checklist (for a new Mac):**
1. `git clone`, then `npm install`: `[skills] OK` message, `.claude/skills` is a symlink to `.agents/skills`.
2. `npm run setup:skills` a second time: still OK, nothing overwritten.
3. Create `.env.local` with `cp`; `npm run check:supabase` prints OK.
4. `npm run lint`, `npm run build` and `npm run dev` work.
5. Claude Code in VS Code lists the skills after a window reload.
6. `brew install gh`, `gh auth login`, `gh repo view elmalicina/Fening`.
7. Wiki: `python3 -m venv .venv`, `pip install -r requirements.txt`, validator prints PASS.
8. Report any README step that was wrong or unclear.
9. Scraper (Node 22.18+/23.6+): `npx playwright install chromium`, `npm run test:scrapers` passes, `npm run scrape:build` writes `scrapers/data/catalog.json`.

Update this entry (and [pending tasks](../tasks/pending-tasks.md)) when the scraper steps are run on macOS.
