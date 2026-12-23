---
type: Decision
title: Scraper source policy
description: A source is scraped only after its terms, robots.txt and permission are checked and recorded.
source: ["team decision, 2026-12-07", "scrapers/README.md", "robots.txt and terms checked by Claude, 2026-12-11", "Konzum removed, 2026-12-23"]
verified: 2026-12-23
timestamp: 2026-12-11
tags: [scraper, legal, decision]
---
# Scraper source policy

- Before a source's scraper is enabled, check and record its terms of use, `robots.txt` and authorization status, with the date, in this wiki.
- No full review before every run. Recheck periodically, when adding a source, or when the scraping method, scope or frequency changes a lot.
- Respect `robots.txt`. Stop if access is denied. No logging in, CAPTCHA solving or getting around blocks.
- If scraping is forbidden or unclear, the source stays disabled until permission is given; its Store uses admin and user prices instead.
- Each Store therefore has a scraper on/off switch. Postponed on 2026-12-11 by the user's choice (all three sources are allowed); add it when a Store must be turned off. Until then, leave that Store out of the command (`npm run scrape -- tropic amko`).

**Why:** early research (2026-12-05) found that bingoshop.ba forbids copying without Bingo's approval. A takedown request during the project would be costly.

## Status (checked 2026-12-11)

Not legal advice; fine for a non-commercial student project. Recheck before a public or paid launch.

| Source | robots.txt | Terms | Status |
| --- | --- | --- | --- |
| Tropic (eshop.tropic.ba) | allows the Store API | commercial use needs permission first (eshop@tropic.ba) | in use; ask Tropic before any commercial launch |
| Amko (amkoshop.ba) | allows shop and API | "Uslovi kupovine" page broken, could not be read | in use; ask Amko before any public launch |
| Bingo (bingotuzla.ba/trgovina) | allows shop pages; Store API answers 401 | none found | in use, HTML pages only (about 30 products) |

Checked and **not usable**:
- Korpa and Glovo (delivery platforms): terms forbid scrapers or allow private use only.
- poredi.ba: `robots.txt` forbids bulk collection.
- Konzum (konzum.co.ba), Mega diskont, Hoše, Robot, Mojmarket: no web shop; only promo flyers as image-only PDFs (would need OCR, promo prices only). Not worth it now. Konzum was removed from Fening on 2026-12-23 ([decision](remove-konzum.md)).
- usporedicijene.ba (FBiH Ministry of Trade): not live yet, copying needs written consent. Best future source (daily prices with GTIN): ask the ministry for data access.
