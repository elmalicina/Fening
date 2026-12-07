---
type: Decision
title: Matt Pocock skills configuration
description: Issue tracker, triage labels and domain docs layout used by the engineering skills.
source: ["CLAUDE.md section 12", "docs/agents/", ".agents/skills/setup-matt-pocock-skills/SKILL.md"]
verified: 2026-12-04
timestamp: 2026-12-07
tags: [skills, github]
---
# Matt Pocock skills configuration

- **Issue tracker:** GitHub Issues, through the `gh` CLI (`docs/agents/issue-tracker.md`).
- **Triage labels:** the five defaults (`docs/agents/triage-labels.md`). The labels are not created on GitHub yet.
- **Domain docs:** single-context. On 2026-12-07 the team decided not to create `GLOSSARY.md` or `docs/adr/`; terms live in [MVP requirements](../project/requirements.md) and decisions in this `decisions/` section.
- **Prerequisite:** each teammate who uses ticket skills installs the GitHub CLI and runs `gh auth login`. It is not installed on the first computer yet.
- Skills never override the approval rules in `CLAUDE.md`.
