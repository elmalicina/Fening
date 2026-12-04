---
type: Process
title: Skills link script (setup-skills.mjs)
description: How .claude/skills is created and checked on each computer.
source: ["scripts/setup-skills.mjs", "package.json", "README.md Troubleshooting"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [skills, scripts]
---
# Skills link script

- `scripts/setup-skills.mjs` runs after `npm install` (`postinstall`) or by hand with `npm run setup:skills`.
- It creates `.claude/skills` as a link to `.agents/skills`, then checks that the link points to the right place.
- It never deletes or overwrites anything. If the link is missing, broken, or wrong, it only reports the problem.
- Tested on Windows only. macOS/Linux (relative symlink) is untested.
- Fixes for each message are in `README.md` (Troubleshooting).

Background: [why skills stay in .agents/skills](../decisions/skills-in-agents-folder.md).
