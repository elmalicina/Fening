# 01: Bring the scraper onto main

**What to build:** The grocery price scraper that currently lives on its own feature branch becomes part of `main` through a normal pull request, so every later ticket starts from the same code. This is a prefactor: it changes no behaviour.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] A pull request from the scraper branch to `main` is opened with a description of what the scraper does
- [ ] The scraper's offline tests and type check pass on the pull request branch
- [ ] Generated scraper data stays out of Git
- [ ] At least one teammate approves; a team member (not Claude) merges
- [ ] The wiki's tech stack entry notes that the scraper is on `main`
