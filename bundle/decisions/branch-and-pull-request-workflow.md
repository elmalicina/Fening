---
type: Decision
title: One branch per task, pull request before merging
description: Team Git workflow for three developers.
source: ["README.md Team workflow", "user approval, 2026-12-04", "wiki said #39 was not merged after it was, user decision, 2026-12-23"]
verified: 2026-12-23
timestamp: 2026-12-23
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

## The wiki and merges

The wiki is updated on the task's branch and reaches `main` only with the merge. A line like "waits for a pull request" was true on the branch but wrong on `main` after the merge (#39, 2026-12-22). So, since 2026-12-23:

- On a branch, write the wiki as it will read on `main`: "Barcodes done, on branch `feature/barcode-and-scan`". Never "waits for a pull request" or "commit left to the user".
- Do not write the pull request number before it exists. GitHub shows what is merged.
- At the start of a session Claude compares the merged pull requests (`git log` on `main`) with the wiki, and proposes a fix when they differ.

Details are in `README.md` (Team workflow).
