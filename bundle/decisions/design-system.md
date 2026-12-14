---
type: Decision
title: Design system from the logo
description: Colours, fonts, layout and shared components of the app, taken from the final Fening logo.
source: ["final logo files sent by the user, 2026-12-14", "UI/UX Pro Max skill searches, 2026-12-14", "design directions A to F discussed and the logo-based system approved by the user, 2026-12-14", "src/index.css", "src/components/"]
verified: 2026-12-14
timestamp: 2026-12-14
tags: [design, frontend, decision]
---
# Design system

The final logo (navy wordmark, blue dot on the "i", a magnifier with a shop awning) sets the look. Six earlier directions (A to F) were shown first; the user chose to build from the logo. The "digital scale" idea (direction D) stays as a navy panel with monospaced digits.

## Tokens

All tokens are in `@theme` in `src/index.css`; each one becomes a Tailwind class (`bg-navy`, `text-muted`, `font-price`). Never write a raw hex value in a component.

| Token | Value | Use |
|---|---|---|
| `navy` | #021c4b | Text, headings, main buttons, the navy panel (read from the logo) |
| `blue` | #0055e6 | Accent: active link, focus ring, links (read from the logo) |
| `blue-light`, `navy-soft` | #8db6ff, #b9c4da | Text on the navy panel |
| `page`, `surface` | #f7f8fa, #ffffff | Page background, header and lists |
| `line`, `line-strong` | #dde2ea, #9aa5b8 | Row lines, input borders |
| `muted`, `warning`, `danger` | #4a5670, #b54708, #b42318 | Secondary text, "items missing", errors |

Text colours pass the 4.5:1 contrast minimum. Colour is never the only signal: "Cheapest" and "missing" always have words.

Fonts, all with č, ć, š, ž, đ: **Outfit** for headings (closest to the logo letters), **Figtree** for body text, **Geist Mono** for prices only. They load from Google Fonts in `index.html`, so no npm package was added; without internet the browser falls back to system fonts.

## Layout and components

- Mobile first. Below `lg` (1024px) the navigation is a bar at the bottom; from `lg` it moves into the header. Content is at most `max-w-6xl` wide.
- Shapes: 8px corners, 1px lines, rows split by lines, no shadows or gradients, controls at least 44px tall.
- Shared parts: `AppLayout` (header, navigation, page frame), `Button`, `TextField` (label, input and errors), `NavIcon`, and `buttonClass` in `src/lib/` so a `Link` can look like a button. The navigation lists only pages that exist.
- Logo files: `public/logo-wordmark.png` and `public/logo-icon.png` (also the favicon), cropped from the PNG and WebP files with a transparent background.

## Tools

The UI/UX Pro Max skill (`.agents/skills/ui-ux-pro-max`) was used for the style, colour and UX rules. Its search script needs Python 3 and no packages; like the wiki checker, it is a tool for the team, never part of the app. Its suggestions Orbitron and Share Tech Mono were dropped because they have no č, ć, š, ž, đ.

## Open

- The logo exists only as PNG and WebP; an SVG would be sharper. The inside of the magnifier is transparent, so the icon needs a light background.
- At small sizes the magnifier "g" can read as a "q".
- Compare-screen parts (total panel, store rows) come with the comparison ticket.
