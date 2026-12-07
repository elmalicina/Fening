---
type: Decision
title: Combined .gitignore and what must never be committed
description: Local and GitHub .gitignore rules were merged; secrets and per-computer files stay out of Git.
source: [".gitignore", "git log e28074b", "user approval, 2026-12-04"]
verified: 2026-12-05
timestamp: 2026-12-05
tags: [git, security]
---
# Combined `.gitignore`

- The repository started with a GitHub Node.js `.gitignore`. Our local rules were kept and the remote's extra rules were added without duplicates.
- Ignored on purpose: `.env` files except `.env.example`, `node_modules`, `.venv/`, `.claude/skills` (the link), `.claude/settings.local.json`.
- Committed on purpose: `.agents/skills/`, `skills-lock.json`, `CLAUDE.md`, `.env.example`, `package-lock.json`, `scripts/`, `bundle/`.
- Scraper (added 2026-12-05): `scrapers/data/` is ignored because it holds generated data, images and test runs. `scrapers/mappings/confirmed.json` and the test fixtures are committed.
- Real keys are shared privately between teammates, never through GitHub. See [environment variables](../process/environment-variables.md).
