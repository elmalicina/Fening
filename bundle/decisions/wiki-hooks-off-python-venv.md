---
type: Decision
title: Wiki hooks off; Python only in a local .venv
description: The wiki is read through CLAUDE.md, and Python stays optional for the React app.
source: ["user decision, 2026-12-04", ".gitignore", "requirements.txt"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [wiki, python]
---
# Wiki hooks off, Python in `.venv`

- The automatic session hooks of the okf-wiki skill are **not** used. `CLAUDE.md` tells Claude to read `bundle/index.md` at session start instead. This avoids a Python requirement and OS-specific commands (`python` vs `python3`).
- Only `bundle/index.md` is read at the start of a session. Other entries are opened only when relevant.
- PyYAML (needed by the wiki validator) is installed in a local `.venv`, never globally. `.venv/` is ignored by Git.
- Running or building the React app never needs Python.
