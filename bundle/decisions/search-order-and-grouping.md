---
type: Decision
title: Search order and product lists
description: Search shows Products sold in more Stores first, a name search is a flat grid, and every subcategory (but "Razno") is one flat list without comparison groups.
source: ["all subcategories as one list, user request, 2026-12-25", "chocolate, candy, biscuits and snacks as one list, user request, 2026-12-24", "user approval and manual tests, 2026-12-21", "pull request #36 merged, git log, 2026-12-21", "src/lib/productOrder.ts, categories.ts, products.ts, ostaloTypes.ts"]
verified: 2026-12-25
timestamp: 2026-12-25
tags: [search, categories, grouping, decision]
---
# Search order and chocolate grouping

- **Why the order.** Few Products are sold in more than one Store, and only those can be compared. So Products sold in more Stores come first (`productOrder.ts`), and in a category the comparison groups with more such Products come first. The group "Razno" is always last.
- **Every subcategory is one list (2026-12-25; chocolate, candy, biscuits and snacks since 2026-12-24).** The comparison groups ("Čokolada mliječna / ostala · sa šećerom" held 793 Products; Mlijeko, Jogurt and Sir had groups of their own) were too many folded rows to browse, so choosing a subcategory shows all its Products at once under a count, the ones sold by more Stores first. `flatList` in `categories.ts` is true for every subcategory except "Razno", whose groups are the types of everything the word rules cannot place. A card keeps a small label with the name of its comparison group, so the variant ("Mlijeko 3.2% · svježe") can still be read. The scraper still gives Products comparison attributes, because matching and the group titles use them. To bring groups back for one subcategory, set `flatList: false` for it in `sub()` of `categories.ts`.
- **A name search is a flat grid.** Typing a name shows the Products at once, not folded groups. The category chips stay visible above the results, so the User can still narrow down.
- **One Čokolada group** (since 2026-12-24 Čokolada has no groups at all, see above). A Product a User submits is saved in the category `cokolada`. Scraped chocolate is often still in "Ostalo", where the name rules (`ostaloTypes.ts`) call it chocolate. The two used to show as two groups called Čokolada. `subcategoryOfOstaloType` (`categories.ts`) and `groupByComparisonGroup` (`products.ts`) now put the name-matched Ostalo Products in the same group as the submitted ones. In the name rules, the Kakao rule comes before the Čokolada rule.
- **Display only.** The scraper and `npm run match` are unchanged: `match` reads only scraped Listings, so a User's Product is never moved or merged by it.
- **Search page and Submissions tab, smaller changes.** Logged-in Users get a "New list" link in the "Adding products to" bar (the bar shows when they have at least one list), and a "Submit a new product" link at the bottom of Search. The nav tab "My submissions" is now "Submissions", with the buttons "Send prices from a receipt" and "Submit a new product".
