---
type: Decision
title: One branch per task, pull request before merging
description: Team Git workflow for three developers.
source: ["README.md Team workflow", "user approval, 2026-12-04"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [git, workflow]
---
# Branch and pull request workflow

- `main` always holds working code.
- Each task gets its own branch (for example `feature/login`), then a pull request reviewed by a teammate.
- Run `git pull` on `main` before starting new work.
- Collaborators: Ajša and Merjem have been added to the repository (confirmed by the user, 2026-12-04).
- GitHub branch protection is configured but **not enforced**, so the rules below are mandatory by discipline (user decision, 2026-12-04; also in `CLAUDE.md` section 13):
  1. Never push directly to `main`.
  2. One separate branch per development task.
  3. Changes go through pull requests only.
  4. At least one teammate's approval before merging.
  5. Never force push.
  6. No pull request is merged without explicit user approval; Claude never merges.

Details are in `README.md` (Team workflow).
