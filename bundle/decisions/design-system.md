---
type: Decision
title: Design system from the logo
description: Colours, fonts, shapes, padding, mascot, light and dark mode, animations and shared components of the app.
source: ["final logo files sent by the user, 2026-12-14", "UI/UX Pro Max skill searches, 2026-12-14", "design directions A to F discussed and the logo-based system approved by the user, 2026-12-14", "redesign prototype and implementation approved step by step by the user, 2026-12-15", "user feedback on the redesign (rounded cards, two home pages, dark mode), 2026-12-15", "new colours, rounded shapes, mascots and even padding chosen by the user step by step, 2026-12-24", "src/index.css", "src/components/", "src/pages/Home.tsx"]
verified: 2026-12-24
timestamp: 2026-12-24
tags: [design, frontend, decision]
---
# Design system

The final logo (navy wordmark, blue dot on the "i", a magnifier with a shop awning) started the look, and the 2026-12-15 redesign made it light and photo-led. On 2026-12-24 (branch `feature/mascots-new-colours`) the user chose new colours for both modes, rounded shapes, see-through parts and the mascot. This replaced the square corners and the "blue and navy only, no glows" rule.

## Tokens

All tokens are in `src/index.css`; each one becomes a Tailwind class (`bg-navy`, `text-muted`, `rounded-card`). Never write a raw hex value in a component. A value with 8 digits is see-through (the last two are the strength).

| Token | Light | Dark | Use |
|---|---|---|---|
| `page` | #f7fbfe | #0e2234 | Page background |
| `surface` | #e6f1facc | #6a747e66 | Cards, inputs |
| `bar` | #f0f7fdd9 | #0e2234e0 | Header, bottom bar |
| `hero`, `watermark` | #c9deefb3, #b4cfe6 | #6a747e40, #2c4661 | Big home panel; the word "FENING" |
| `blue-wash` | #c9deef | #6a747e99 | Cheapest Store, icon backgrounds |
| `line`, `line-strong` | #afcbe3, #6385a6 | #6a747e, #a4a4a2 | Lines; input borders, price bars |
| `banner`, `on-banner` | #afcbe3, #1f2f47 | #2a5a92, #ffffff | Account banner and its text |
| `navy`, `muted` | #1f2f47, #43546b | #f7f8f9, #d3d6d9 | Main text, secondary text |
| `blue`, `on-blue` | #1f5a96, #ffffff | #7cb8ff, #0e2234 | Buttons, links; text on them |
| `best` | #0b5d40 | #7fe3b8 | The cheapest price |
| `coral` | #b02a48 | #ffa3b1 | Some icons and arrows |
| `warning`, `danger` | #8a3a00, #a11a1a | #ffc38a, #ffb4ab | "Items missing", errors |
| `photo` | #f5f8fd | same | Panel behind product photos |

- The light palette is five very pale blues, so text and buttons use darker blues.
- Dark mode was grey only at first; the user found it monotonous, so sky blue, mint and coral were added.
- In dark mode `text-blue` is a little lighter (#9ccbff) than the buttons, to read well on a card.
- Text passes 4.5:1 (large text 3:1) in both modes. Colour is never the only signal: "Cheapest" and "missing" always have words.

Fonts, all with č, ć, š, ž, đ: **Outfit** for headings, **Figtree** for body text, **Geist Mono** for prices only, loaded from Google Fonts in `index.html` (no npm package).

## Shapes, padding and motion

- Rounded: buttons, chips and the search bars are pills, cards 20px (`rounded-card`), inputs and small boxes 12px. Base rules in `index.css` round boxes that have no `rounded-*` class.
- Padding is equal on all four sides: cards, rows and windows `p-5` (20px), small boxes inside a card `p-3`, the two big home panels `p-6` and from `sm` `p-10`. Product cards in Search use `p-3`.
- See-through: header, bottom bar, home panel and cards. Pop-up windows are never see-through, because the page behind disturbs reading.
- Buttons (`buttonClass`): primary is blue, secondary has a 2px outline, at least 44px tall. They lift a little on hover.
- Animations are CSS only (no library): `animate-rise`, `animate-fade`, `animate-grow` (the Compare price bars), and `animate-float`, `animate-wiggle`, `animate-jump` for the mascot. All are off when the system asks for reduced motion.

## Mascot

- `src/components/Mascot.tsx` with seven poses: `wave`, `peek`, `list`, `idea`, `thinking`, `success`, `detective`. It is decoration: screen readers skip it, and the text beside it says the same.
- Each pose has a light and a dark picture in `public/mascots/` (WebP, about 20 to 30 KB). They are the user's drawings, recoloured: the darker blue outside, the lighter inside, pink cheeks and tongue. Without the pink he looked lifeless.
- It is on Home, Log in, Sign up, Search, empty lists, "not found" and "sent" messages, and the "please log in" boxes.

## Light and dark mode

- `<html data-theme="light|dark">` picks the mode; `index.css` gives the same tokens dark values, so pages need no edits. `dark:` classes exist for the few exceptions.
- A small script in `index.html` sets the mode before the page draws (no white flash): the saved choice, otherwise the browser setting.
- The sun/moon button (`ThemeToggle`, logic in `src/lib/theme.ts`) is in the header on every screen size. A click is saved in `localStorage` (`fening.theme`); until then the app follows the system, also when it changes.

## Pages

- Prices are hidden on Home and Search; they appear only on Compare.
- Home (`src/pages/Home.tsx`) differs by login. Guests get a hero with search, "How Fening works" (three cards with icons, no numbers), categories and an account banner. Users get "Welcome back", their latest search, their last list (the one search adds to) and categories.
- The latest search is kept per account in `localStorage` (`src/lib/recentSearch.ts`), never in Supabase.
- Search shows products as small photo cards, 2 to 5 per row, about three rows per screen. Compare marks the cheapest store in green (`best`), with price bars for complete stores only.

## Layout and components

- Mobile first. Below `lg` (1024px) the navigation is a bar at the bottom; from `lg` it is in a 72px header. Labels in the bottom bar stay on one line. The Admin tabs are in two columns below `sm` (640px). Content is at most `max-w-6xl` wide.
- Shared parts: `AppLayout`, `Button`, `TextField`, `NavIcon`, `ProductImage` (`sm` or `lg`), `ThemeToggle`, `SignInPrompt`, and `buttonClass` so a `Link` can look like a button.
- Logo files: `public/logo-wordmark.png` (light), `public/logo-wordmark-dark.png` (white letters, light blue details) and `public/logo-icon.png`.

## Tools

The UI/UX Pro Max skill (`.agents/skills/ui-ux-pro-max`) was used for style and UX rules; its Python script is a team tool, never part of the app.

## Open

- List rows have no product photos: the list data has no image field, and adding one changes `src/lib/`. Category tiles have no photos.
- Pages behind the login were not checked in the browser with the 2026-12-24 look (needs a real account).
- The user also sent a logo with a € on the "i"; it is not used, because the app shows prices in KM.
- The logo exists only as PNG and WebP; an SVG would be sharper. At small sizes the magnifier "g" can read as a "q".
