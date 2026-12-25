---
type: Decision
title: Bosnian by default, English as an option
description: The app is in Bosnian; a BS | EN switch in the header changes every page. Own small dictionary, no library.
source: ["user request and approval of option A (own dictionary), 2026-12-23", "user feedback on category and list names, 2026-12-23"]
verified: 2026-12-23
timestamp: 2026-12-23
tags: [i18n, language, ui]
---
# Bosnian by default, English as an option

Fening is for shoppers in Bosnia, so the interface is Bosnian. English is for people who do not speak Bosnian.

- **How:** our own dictionary, no i18n library. `src/i18n/bs.ts` has every text; `src/i18n/en.ts` must have the same keys (TypeScript checks it). Components call `const { t, tCount } = useT()` from `src/lib/language.ts`. Pure helpers are in `src/lib/translate.ts`, so `npm test` can use them.
- **Choice:** BS | EN buttons in the header. Saved in the browser (`localStorage` key `fening.language`); default Bosnian. `index.html` sets `<html lang>`.
- **Plurals:** Bosnian rules with `.one`, `.few`, `.other` keys ("1 proizvod, 3 proizvoda, 5 proizvoda").
- **Lib messages** (validation, login, barcode, brands, receipt form) take a last `language` argument that defaults to `'en'`, so the existing English tests stay valid. Components pass the current language.
- **Data stays as it is:** product names from the Stores are Bosnian in both languages. Category names (`nameEn` in `categories.ts`) and variant values in group titles (`src/i18n/attributes.ts`) are translated, with no Bosnian words left in English ("Kajmak" is "Clotted cream"). The 35 words of the sweets and dairy categories (cheese, cream, chocolate, biscuits, snacks, candy) were added on 2026-12-25, after "surutka" and "tvrdi i polutvrdi" showed up untranslated on the Search page; `src/i18n/attributes.test.ts` lists them. A value that only repeats the first word of its category is left out of the title ("Candy and chewing gum", not "... candy"); the title code is in `src/lib/groupTitle.ts`.
- **Automatic list names** are saved as "Lista bez imena N". `showListName` shows them, and the older "Unnamed list N", in the current language. Names a User typed are never changed.
- **Still English:** error texts that come straight from Supabase, and the matcher's reason in Product matches.

A new text goes into both dictionaries; never write user-facing text straight into a component.
