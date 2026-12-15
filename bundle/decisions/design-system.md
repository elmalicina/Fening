---
type: Decision
title: Design system from the logo
description: Colours, fonts, shapes, light and dark mode, animations and shared components of the app, taken from the Fening logo and the 2026-12-15 redesign.
source: ["final logo files sent by the user, 2026-12-14", "UI/UX Pro Max skill searches, 2026-12-14", "design directions A to F discussed and the logo-based system approved by the user, 2026-12-14", "redesign prototype and implementation approved step by step by the user, 2026-12-15", "user feedback on the redesign (rounded cards, two home pages, dark mode), 2026-12-15", "src/index.css", "src/components/", "src/pages/Home.tsx"]
verified: 2026-12-15
timestamp: 2026-12-15
tags: [design, frontend, decision]
---
# Design system

The final logo (navy wordmark, blue dot on the "i", a magnifier with a shop awning) sets the look. The 2026-12-15 redesign (branch `feature/ui-redesign`) made it light and photo-led, after a design prototype the user reviewed: blue and navy only, no glows, no shadows.

## Tokens

All tokens are in `@theme` in `src/index.css`; each one becomes a Tailwind class (`bg-navy`, `text-muted`, `rounded-card`). Never write a raw hex value in a component.

| Token | Light | Use |
|---|---|---|
| `navy` | #021c4b | Main text, headings, outlines (light in dark mode) |
| `blue`, `blue-hover` | #0055e6, #0046bd | Main buttons, active link, links, "Cheapest" |
| `on-blue` | #ffffff | Text on blue (dark navy in dark mode) |
| `page`, `surface` | #f7f8fa, #ffffff | Page background; header, panels, cards |
| `line`, `line-strong` | #dde2ea, #9aa5b8 | Row lines, input borders |
| `photo` | #f5f8fd | Pale panel behind product photos; stays light in dark mode |
| `blue-wash`, `watermark` | #f3f7fe, #e4ecfa | Cheapest store, home hero; the big "FENING" word |
| `muted`, `warning`, `danger` | #4a5670, #b54708, #b42318 | Secondary text, "items missing", errors |

Text colours pass 4.5:1 in both modes. Colour is never the only signal: "Cheapest" and "missing" always have words.

Fonts, all with č, ć, š, ž, đ: **Outfit** for headings, **Figtree** for body text, **Geist Mono** for prices only, loaded from Google Fonts in `index.html` (no npm package).

## Shapes and motion

- Square by default: the `--radius-*` tokens are 0, so old `rounded-*` classes give square corners. Only product cards, search bars and the home page cards and tiles use `rounded-card` (12px), as the user asked.
- Buttons (`buttonClass`): primary is blue, secondary is a 2px navy outline, at least 44px tall.
- Animations are CSS only (no library): `animate-rise`, `animate-fade` and `animate-grow` (the Compare price bars). They run once when something appears and are off when the system asks for reduced motion.

## Light and dark mode

- `<html data-theme="light|dark">` picks the mode; `index.css` gives the same tokens dark values, so pages need no edits. `dark:` classes exist for the few exceptions.
- A small script in `index.html` sets the mode before the page draws (no white flash): the saved choice, otherwise the browser setting.
- The sun/moon button (`ThemeToggle`, logic in `src/lib/theme.ts`) is in the header on every screen size. A click is saved in `localStorage` (`fening.theme`); until then the app follows the system, also when it changes.

## Pages

- Prices are hidden on Home and Search; they appear only on Compare.
- Home (`src/pages/Home.tsx`) differs by login. Guests get a hero with search, "How Fening works" (three cards with icons, no numbers), categories and an account banner. Users get "Welcome back", their latest search, their last list (the one search adds to) and categories.
- The latest search is kept per account in `localStorage` (`src/lib/recentSearch.ts`), never in Supabase.
- Search shows products as small photo cards, 2 to 5 per row, about three rows per screen. Compare shows the cheapest store in blue with price bars for complete stores only.

## Layout and components

- Mobile first. Below `lg` (1024px) the navigation is a bar at the bottom; from `lg` it is in a 72px header. Content is at most `max-w-6xl` wide.
- Shared parts: `AppLayout`, `Button`, `TextField`, `NavIcon`, `ProductImage` (`sm` or `lg`), `ThemeToggle`, `SignInPrompt`, and `buttonClass` so a `Link` can look like a button.
- Logo files: `public/logo-wordmark.png` and `public/logo-icon.png`. In dark mode the wordmark is shown white with a CSS filter.

## Tools

The UI/UX Pro Max skill (`.agents/skills/ui-ux-pro-max`) was used for style and UX rules; its Python script is a team tool, never part of the app.

## Open

- List rows have no product photos: the list data has no image field, and adding one changes `src/lib/`. Category tiles have no photos.
- The logged-in home page was not tested in the browser by Claude (needs a real account).
- The logo exists only as PNG and WebP; an SVG would be sharper. At small sizes the magnifier "g" can read as a "q".
