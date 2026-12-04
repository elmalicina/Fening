---
type: Decision
title: Commits use a GitHub noreply email, set per repository
description: Git author identity is configured locally, with a private GitHub noreply address.
source: ["user instruction, 2026-12-04", "git config --local"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [git, privacy]
---
# Noreply commit email

- Each teammate sets their Git name and email **for this repository only** (`git config --local`), using their GitHub noreply address (GitHub → Settings → Emails).
- Reason: commit authors are public on GitHub, and a personal email in history cannot be removed without rewriting history (force push is not used).
- Known: the first commit on GitHub (`77f776e`) was made on GitHub's website and shows a personal email. It was left as it is.
- No `Co-Authored-By` trailer in commits, per the user's instruction on 2026-12-04.
