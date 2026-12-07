# 02: Check scraping sources and add per-Store switches

**What to build:** Before any Store is scraped regularly, the team knows and has recorded whether scraping it is allowed, and the scraper only runs for Stores that are switched on. A disabled Store is skipped with a clear message, and its prices come from Admins and Users instead.

**Blocked by:** 01 (Bring the scraper onto main)

**Status:** ready-for-agent

- [ ] Terms of use, robots.txt and permission status of eshop.tropic.ba, amkoshop.ba and bingotuzla.ba are read and recorded in the wiki with the check date
- [ ] Each Store has an on/off scraper switch; a Store whose status is forbidden or unclear is off
- [ ] Running the scraper skips disabled Stores and says so
- [ ] A test shows a disabled Store is never scraped
- [ ] The wiki source policy entry is updated with the status of each Store
