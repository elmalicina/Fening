---
type: Process
title: Wiki maintenance
description: How to read, edit and validate this wiki.
source: ["SPEC.md", "scripts/validate.py", "README.md Project wiki"]
verified: 2026-12-04
timestamp: 2026-12-04
tags: [wiki, python]
---
# Wiki maintenance

- **Reading:** start with `bundle/index.md` only. Open other entries when the task needs them.
- **Editing:** one concept per file, short, with the frontmatter described in `SPEC.md`. Do not repeat `CLAUDE.md` or `README.md`; point to them. Never write secret values.
- **Updating:** after each approved task, propose a wiki update and wait for approval (rule in `CLAUDE.md`).
- **Validating:** needs Python and the local `.venv`. Commands are in `README.md` (Project wiki).
- Python is optional for everything else, see [the decision](../decisions/wiki-hooks-off-python-venv.md).
