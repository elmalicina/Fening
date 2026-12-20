---
type: Decision
title: Receipt aliases
description: How Fening remembers a Store's receipt name for a Product when an Admin approves a receipt line, and suggests that Product first next time (ticket 19).
source: ["ticket 19 plan approved by the user, 2026-12-20", "supabase/migrations/20261220220604_receipt_aliases.sql", "src/lib/receiptSuggestions.ts", "src/pages/SubmitReceipt.tsx", "src/pages/Admin.tsx"]
verified: 2026-12-20
timestamp: 2026-12-20
tags: [receipts, suggestions, admin, rls, supabase, decision]
---
# Receipt aliases

- A receipt line now saves the name OCR read (`price_submissions.receipt_line`). A line typed by hand has none. The Admin card shows it: "Receipt line: … Approving remembers this name for Bingo."
- **A trigger remembers it.** When a receipt line becomes approved, a trigger on `price_submissions` writes the alias (Store, receipt name, Product) into `receipt_aliases`. A newer approval of the same name replaces the old one. The trigger covers both kinds of approval (existing Product, and new Product created or linked), so `review_submission` and `review_new_product` did not change. Chosen by the user over editing both functions a third time.
- **Only an approval writes an alias.** The write policies require an Admin, in their own name, and `pg_trigger_depth() > 0` (inside the trigger). So nobody writes an alias directly, not even an Admin. Everyone reads aliases, also Guests, but not `approved_by`.
- **The text is saved as read; the app compares it.** `receiptKey()` in `src/lib/receiptSuggestions.ts` ignores dots, spaces and capitals with the scraper's `nameTokens`, and keeps the package size: "MLIJ.DUK.2,8%1L" equals "mlij duk 2,8% 1l", but "MILKA 100G" is not "MILKA 300G". The rule exists only in JavaScript. Chosen by the user.
- **Per Store.** The receipt page loads the aliases of the chosen Store once OCR found lines. The remembered Product comes first, even when its name looks different, with the note "The first one was chosen for this name on an earlier receipt from this store." The usual suggestions follow. If loading fails, the suggestions work as before.

**Why:** the ticket asks that an Admin's approval, never a User's choice, teaches Fening a Store's receipt names. A trigger keeps that in one place, and comparing in the app reuses the code the suggestions already use.

**Known limits:** receipts sent before this change have no saved name, so they taught nothing. A wrong approval teaches a wrong alias, until a later approval of the same name replaces it; it cannot be deleted from the app.
