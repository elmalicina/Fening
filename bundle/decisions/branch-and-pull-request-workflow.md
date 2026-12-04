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
- Not enforced yet: GitHub branch protection must be set by the repository owner in the browser.

Details are in `README.md` (Team workflow).
