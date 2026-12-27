# Fening

Fening compares grocery prices in three supermarkets in Bosnia and Herzegovina:
**Tropic, Amko and Bingo**. You search for products, put them on a shopping list
and see which store is the cheapest, or how much you save by shopping in more
than one store.

This is a student project. The app runs locally and is in Bosnian, with an
English option.

## What the app can do

| Who | What |
| --- | --- |
| Guest | search products and categories, make a temporary shopping list, compare stores |
| User | save several lists, send prices, new products and receipts, look up a product by its barcode |
| Admin | check what users sent, confirm product matches, set prices, brands and barcodes |

## Technologies

- **App:** React, TypeScript, Vite, Tailwind CSS, React Router
- **Database and login:** Supabase (PostgreSQL with row level security)
- **Reading receipts:** PaddleOCR in the browser (`ppu-paddle-ocr`)
- **Reading barcodes:** `barcode-detector`
- **Collecting prices:** Node.js scripts and Playwright
- **Checks:** ESLint and the Node.js test runner

## How to run it

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22.18 or
newer (23.6 or newer for version 23). It works on Windows and macOS.

1. Download the project and install the packages:

   ```bash
   git clone https://github.com/elmalicina/Fening.git
   cd Fening
   npm install
   ```

2. Copy the example environment file:

   ```bash
   copy .env.example .env.local   # Windows
   cp .env.example .env.local     # macOS / Linux
   ```

3. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in
   `.env.local`. Get the values privately from a team member. Git ignores this
   file, so never put the values anywhere else in the project. Check them with:

   ```bash
   npm run check:supabase
   ```

4. Start the app and open http://localhost:5173:

   ```bash
   npm run dev
   ```

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | starts the app for development |
| `npm run build` | checks the types and builds the app into `dist/` |
| `npm run preview` | shows the built app |
| `npm run lint` | checks the code with ESLint |
| `npm test` | runs the tests of the app |
| `npm run test:scrapers` | runs the tests of the scraper |
| `npm run typecheck:scrapers` | checks the types of the scraper |

The commands that collect prices and save them to the database are in
[scrapers/README.md](scrapers/README.md). The app does not need them to run.

## Folders

| Folder | What is in it |
| --- | --- |
| `src/pages/` | the pages of the app |
| `src/components/` | parts used on more than one page |
| `src/lib/` | logic, hooks and work with the database |
| `src/i18n/` | Bosnian and English texts |
| `public/` | logo and mascot pictures |
| `scrapers/` | scripts that collect prices and match the same products |
| `supabase/migrations/` | SQL files that create the database |
| `scripts/` | check of the Supabase connection |
| `docs/ocr-samples/` | text of sample receipts, used by the tests |

## Database

The SQL files in `supabase/migrations/` are applied with the Supabase CLI, never
by hand:

```bash
npx supabase login
npx supabase link --project-ref <ref>
npx supabase db push --remote --dry-run   # shows what would run
npx supabase db push --remote
```

## Planning and rules

- [Project specification](https://github.com/elmalicina/Fening/issues/53)
- [Development plan: the 20 tickets](https://github.com/elmalicina/Fening/issues/54)
- [Project rules and team workflow](https://github.com/elmalicina/Fening/issues/55)
- [Project wiki with all decisions](https://github.com/elmalicina/Fening/tree/3c121eb/bundle)
  (an older version of the repository)

## Use of AI

We used [Claude Code](https://claude.com/claude-code) by Anthropic as a helper
for planning, writing code, testing and documentation. We approved the plans and
decisions, and changes went into `main` through pull requests.

Claude Code can be extended with skills (instructions for one kind of task).
These were installed during development. The app does not need them, so they are
no longer in the repository.

| Source | Skills |
| --- | --- |
| [Matt Pocock](https://github.com/mattpocock/skills): planning | `grill-me`, `grill-with-docs`, `grilling`, `to-spec`, `to-tickets`, `to-questionnaire`, `triage`, `wayfinder`, `research`, `prototype`, `domain-modeling` |
| Matt Pocock: code and testing | `implement`, `implement-spec`, `tdd`, `diagnosing-bugs`, `code-review`, `codebase-design`, `improve-codebase-architecture`, `pr`, `git-guardrails-claude-code`, `setup-pre-commit`, `setup-ts-deep-modules`, `migrate-to-shoehorn` |
| Matt Pocock: writing and other | `ask-matt`, `chief-of-staff`, `claude-handoff`, `handoff`, `loop-me`, `perfect-docs`, `retro`, `scaffold-exercises`, `setup-matt-pocock-skills`, `software-factory`, `teach`, `wait-what`, `wizard`, `writing-beats`, `writing-for-agents`, `writing-fragments`, `writing-shape` |
| [Supabase](https://github.com/supabase/agent-skills) | `supabase`, `supabase-postgres-best-practices` |
| Design | `ui-ux-pro-max`, `design-taste-frontend`, `impeccable`, `theme-factory` |
| Project wiki | `okf-wiki` |
