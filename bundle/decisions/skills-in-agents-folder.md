---
type: Decision
title: Skills stay in .agents/skills and are linked to .claude/skills
description: One copy of the 43 skills, shared with Claude Code through a per-computer link.
source: ["user approval, 2026-12-04", "scripts/setup-skills.mjs", "skills-lock.json"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [skills, claude-code]
---
# Skills stay in `.agents/skills`

- The skills were installed with the `skills` tool, which uses `.agents/skills/` and records them in `skills-lock.json`. Both are committed.
- Claude Code only reads `.claude/skills/`, so that path is a link (junction on Windows, symlink on macOS/Linux) created by `scripts/setup-skills.mjs`.
- The link is ignored by Git because it is different on every computer. It is created automatically by `npm install`.
- Why not copy the skills: two copies would drift apart and break `skills` updates.

How it works and how to fix it: [skills link script](../process/skills-link-script.md).
