# Fening

## Team setup

### Supported systems

The project runs on **Windows** and **macOS** (Linux should also work). The
setup uses only Node.js tools, so no OS-specific packages are needed. Where a
command differs, both versions are shown below.

### What to install first

| Tool | Needed for | Windows | macOS |
| --- | --- | --- | --- |
| Git | everything | https://git-scm.com | `xcode-select --install`, or `brew install git` |
| Node.js 20.19+ or 22.12+ (includes `npm`) | running the app | https://nodejs.org (LTS) | https://nodejs.org (LTS), or `brew install node` |
| GitHub CLI `gh` | ticket skills only | `winget install --id GitHub.cli` | `brew install gh` |
| Python 3 | wiki validation only (optional) | https://python.org | `brew install python` (or the python.org installer) |

Check the versions with `node -v`, `git --version`, `gh --version` and
`python --version` (macOS: `python3 --version`). Open a **new** terminal after
installing so the commands are found.

### First-time setup (every team member, every computer)

Use the VS Code terminal (PowerShell or Command Prompt on Windows, Terminal or
zsh on macOS).

```bash
git clone https://github.com/elmalicina/Fening.git
cd Fening
npm install
```

`npm install` installs the dependencies **and** automatically sets up the
Claude Code skills (see below). After it finishes, reload VS Code
(`Ctrl+Shift+P` → **Developer: Reload Window**) or start a new Claude Code
session so Claude Code picks up the skills.

Then create your local environment file from the example:

```bash
copy .env.example .env.local   # Windows (Command Prompt / PowerShell)
cp .env.example .env.local     # macOS / Linux

# Note: files starting with a dot are hidden in macOS Finder (Cmd+Shift+.
# shows them). VS Code shows them in the file list on both systems.
```

Open `.env.local` and fill in the values. Get them **privately** from a
teammate (never through GitHub). `.env.local` is ignored by Git, so your keys
stay on your computer.

The variable names must start with `VITE_` (Vite hides all other variables
from the browser). Check that your values work:

```bash
npm run check:supabase
```

It prints only `OK` or `FAILED` with a reason and never shows your keys.
The shared client for the app is in `src/lib/supabase.ts`.

Start the development server:

```bash
npm run dev
```

### Grocery price scraper (optional)

A separate Node.js tool in `scrapers/` collects prices from Tropic, Amko and
Bingo. The app does not need it. It needs Node 22.18+ or 23.6+ and, once per
computer, `npx playwright install chromium`. Commands, matching rules and
limitations are in [scrapers/README.md](scrapers/README.md).

```bash
npm run test:scrapers   # offline tests
npm run scrape:all      # scrape all stores, then build scrapers/data/catalog.json
```

### GitHub CLI (only for the ticket skills)

The issue and ticket skills use the GitHub CLI. It is not needed to run the
app. Issues live in `elmalicina/Fening`, so your GitHub account must be a
collaborator on that repository.

```bash
winget install --id GitHub.cli    # Windows (then open a new terminal)
brew install gh                   # macOS (https://brew.sh); or use the installer from https://cli.github.com

gh auth login                     # once; choose GitHub.com, HTTPS, "Login with a web browser"
gh auth status                    # should say "Logged in"
gh repo view elmalicina/Fening    # should show the repository
```

`gh auth login` stores your login in the system keychain (Windows Credential
Manager or macOS Keychain). Never paste a token into a file in this project.

### Team workflow

- `main` always contains working code.
- Create one branch per task, for example `git checkout -b feature/login`.
- Push your branch and open a **pull request**. A teammate reviews it before
  it is merged into `main`.
- Run `git pull` on `main` before starting new work.

### How the Claude Code skills work

- The real skill files live in **`.agents/skills/`**. This folder is committed
  to Git, together with **`skills-lock.json`** (the list of installed skills
  and their versions).
- Claude Code looks for skills in **`.claude/skills/`**.
- `scripts/setup-skills.mjs` creates `.claude/skills` as a **link** to
  `.agents/skills`, so there is only one copy of every skill:
  - Windows: a *junction* (no Administrator rights needed)
  - macOS / Linux: a relative *symbolic link*
- The link is different on every computer, so it is listed in `.gitignore`
  and is **never committed**.

The script runs automatically after `npm install`. To run it by hand:

```bash
npm run setup:skills
```

It never deletes or overwrites anything. It only creates the link if nothing
is there yet, and checks that an existing link points to `.agents/skills`.

### Adding or updating skills

1. Install or update the skill with the `skills` tool (it puts files in
   `.agents/skills/` and updates `skills-lock.json`).
2. Commit the changes in `.agents/skills/` and `skills-lock.json`.
3. Teammates pull the changes. The link already exists, so the new skill
   appears automatically (reload VS Code if needed).

### Project wiki

The project knowledge base (decisions, setup, progress) lives in `bundle/`.
Start with `bundle/index.md`. Format rules are in `SPEC.md`.

**Python is optional.** You only need it to *validate* the wiki after editing
it. Running or building the app never needs Python. The wiki checker needs the
PyYAML package, which is installed in a local virtual environment (`.venv`,
ignored by Git) so nothing is installed globally:

```bash
python -m venv .venv                      # once per computer (macOS: python3 -m venv .venv)
.venv\Scripts\activate                    # Windows
source .venv/bin/activate                 # macOS / Linux
pip install -r requirements.txt           # once
python scripts/validate.py --bundle bundle   # must say PASS (macOS: python3 if python is not found)
```

Notes:
- Windows PowerShell may refuse `activate` ("running scripts is disabled").
  Either use Command Prompt, or skip activation and call the venv's Python
  directly: `.venv\Scripts\python.exe scripts/validate.py --bundle bundle`.
- On macOS the same shortcut works: `.venv/bin/python scripts/validate.py --bundle bundle`.
- After activating, `python` works on both systems. Type `deactivate` to leave.

### Troubleshooting

Run `npm run setup:skills` and read the `[skills]` message:

| Message | Meaning | What to do |
| --- | --- | --- |
| `OK: .claude/skills → .agents/skills (N skills found)` | Everything works. | If Claude Code does not show the skills, reload VS Code. |
| `.claude/skills is a real folder, not a link` | Someone created a normal folder there. | Check that it contains nothing you need, move or rename it, then run `npm run setup:skills` again. |
| `.claude/skills is a broken link` | The link points to a folder that no longer exists (for example, the project was moved on Windows). | Delete only the `.claude/skills` link (not `.agents/skills`), then run `npm run setup:skills` again. |
| `.claude/skills points to the wrong folder` | The link points somewhere other than this project's `.agents/skills`. | Delete only the `.claude/skills` link, then run `npm run setup:skills` again. |
| `.agents/skills was not found` | The skills folder is missing from your copy. | Run `git pull` or re-clone the repository. |
| `Unexpected error: ...` | The link could not be created or checked. | Make sure you have write permission in the project folder, then try again. |

> Deleting the link is safe: removing `.claude/skills` does **not** delete the
> real files in `.agents/skills`. On Windows, use `rmdir .claude\skills` in
> Command Prompt (do not delete the folder's contents). On macOS, use
> `rm .claude/skills` (no `-r`, no trailing slash).

---

# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

You can also install [eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
