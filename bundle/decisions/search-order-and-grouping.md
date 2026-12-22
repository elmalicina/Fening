---
type: Decision
title: Search order and chocolate grouping
description: Search shows Products sold in more Stores first, a name search is a flat grid, and scraped and User-submitted chocolate share one Čokolada group.
source: ["user approval and manual tests, 2026-12-21", "pull request #36 merged, git log, 2026-12-21", "src/lib/productOrder.ts, categories.ts, products.ts, ostaloTypes.ts"]
verified: 2026-12-22
timestamp: 2026-12-22
tags: [search, categories, grouping, decision]
---
# Search order and chocolate grouping

- **Why the order.** Few Products are sold in more than one Store, and only those can be compared. So Products sold in more Stores come first (`productOrder.ts`), and in a category the comparison groups with more such Products come first. The group "Razno" is always last.
- **A name search is a flat grid.** Typing a name shows the Products at once, not folded groups. The category chips stay visible above the results, so the User can still narrow down.
- **One Čokolada group.** A Product a User submits is saved in the category `cokolada`. Scraped chocolate is often still in "Ostalo", where the name rules (`ostaloTypes.ts`) call it chocolate. The two used to show as two groups called Čokolada. `subcategoryOfOstaloType` (`categories.ts`) and `groupByComparisonGroup` (`products.ts`) now put the name-matched Ostalo Products in the same group as the submitted ones. In the name rules, the Kakao rule comes before the Čokolada rule.
- **Display only.** The scraper and `npm run match` are unchanged: `match` reads only scraped Listings, so a User's Product is never moved or merged by it.
- **Search page and Submissions tab, smaller changes.** Logged-in Users get a "New list" link in the "Adding products to" bar (the bar shows when they have at least one list), and a "Submit a new product" link at the bottom of Search. The nav tab "My submissions" is now "Submissions", with the buttons "Send prices from a receipt" and "Submit a new product".
