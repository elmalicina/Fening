# decisions

Approved technical and team decisions, with the reason.

- [Skills stay in .agents/skills](skills-in-agents-folder.md): one copy, linked to .claude/skills
- [Branch and pull request workflow](branch-and-pull-request-workflow.md): one branch per task
- [Combined .gitignore](combined-gitignore.md): what is and is not committed
- [Noreply commit email](noreply-commit-email.md): privacy of commit authors
- [Wiki hooks off, Python in .venv](wiki-hooks-off-python-venv.md): Python stays optional
- [Supabase client, publishable key only](supabase-client-publishable-key.md): client and connection check
- [Matt Pocock skills configuration](agent-skills-configuration.md): issue tracker, labels, domain docs
- [Scraper integration and product matching](scraper-product-matching.md): separate Node tool, barcode + name matching
- [Stack additions](stack-additions.md): Playwright, React Router, PaddleOCR (ppu-paddle-ocr), barcode-detector
- [Scraper source policy](scraper-source-policy.md): check terms and robots.txt before enabling a scraper
- [Scraper reads every page](scraper-full-pagination.md): whole categories instead of 25 products, 50 per Tropic request
- [Ingest then match](ingest-then-match.md): listings stored first in Supabase, matching never deletes them
- [Receipt images](receipt-images-privacy.md): private bucket, deleted after review
- [Receipt submissions](receipt-submissions.md): many prices from one photo, reviewed one by one, photo deleted by the Admin's browser
- [Receipt suggestions](receipt-suggestions.md): likely Products for each receipt line, and the New product fields filled in from it
- [Supabase CLI migrations](supabase-cli-migrations.md): `npx supabase db push`, the database keeps a migration history
- [OCR engine](ocr-engine.md): PaddleOCR in the browser replaces Tesseract.js
- [Design system](design-system.md): colours, fonts, shapes, light and dark mode, and the two home pages; mobile and desktop
- [Guest list lasts one session](guest-list-session.md): `sessionStorage`, deleted when the tab closes
- [Price submissions and Admin review](price-submissions.md): Users submit, Admins approve in one database function; scraped prices win
- [New Product submissions](new-product-submissions.md): Users submit a missing Product, Admins create it or link it to an existing one
- [Two-level categories](category-hierarchy.md): main categories and subcategories shared by search, the form, the database and the scraper
- [Brands table and Admin brand tabs](admin-brands.md): brands and spellings in a table, Admins fill in missing brands, the matcher keeps their choice
- [Admin price entry](admin-price-entry.md): Admins set a price directly, one hand-made Listing per Store and Product, scraped prices win
- [Receipt aliases](receipt-aliases.md): an approved receipt line teaches its Store's name for the Product, suggested first next time
- [Search order and chocolate grouping](search-order-and-grouping.md): Products sold in more Stores first, a name search is a flat grid, chocolate, candy, biscuits and snacks are one flat list
- [Sign-up with a username, forgot password and the Profile tab](accounts-and-profile.md): username in Supabase metadata, password reset (tested), change username and Log out; no Google sign-in
- [Barcodes and the Scan page](barcode-and-scan.md): Admins type a Product's barcode, Users take or choose a picture (read by barcode-detector) or type the number and see the prices
- [Bosnian by default](bosnian-language.md): BS | EN switch, own dictionary in `src/i18n/`, no library
- [Konzum removed](remove-konzum.md): three Stores (Bingo, Amko, Tropic); Konzum and its test data deleted
