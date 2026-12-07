---
type: Decision
title: Scraper source policy
description: A source is scraped only after its terms, robots.txt and permission are checked and recorded.
source: ["team decision, 2026-12-07", "scrapers/README.md on branch feature/scraper-integration"]
verified: 2026-12-07
timestamp: 2026-12-07
tags: [scraper, legal, decision]
---
# Scraper source policy

- Before a source's scraper is enabled, check and record its terms of use, `robots.txt` and authorization status, with the date, in this wiki.
- No full review before every run. Recheck periodically, when adding a source, or when the scraping method, scope or frequency changes a lot.
- Respect `robots.txt`. Stop if access is denied. No logging in, CAPTCHA solving or getting around blocks.
- If scraping is forbidden or unclear, the source stays disabled until permission is given; its Store uses admin and user prices instead.
- Each Store therefore has a scraper on/off switch.

**Why:** early research (2026-12-05) found that bingoshop.ba forbids copying without Bingo's approval. A takedown request during the project would be costly.

**Status:** Tropic (eshop.tropic.ba), Amko (amkoshop.ba) and Bingo (bingotuzla.ba) are not yet checked.
