# Fening – Project Development Instructions

## 1. Strict User Approval

- Never start a new phase, task, or feature without explicit user approval.
- Work only on the currently approved task.
- Completing one task does not authorize the next task.
- Stop immediately after completing the approved task and wait for further instructions.
- Never assume that silence means approval.
- Do not implement additional features or improvements without asking first.

## 2. Planning Before Implementation

Before making any changes:

- Analyze the current project structure.
- Explain what you intend to do and why.
- List all files you intend to create, modify, or delete.
- Explain which technologies, libraries, and skills you intend to use.
- Present alternative approaches when applicable.
- Ask questions whenever requirements are unclear.
- Wait for explicit user approval before proceeding.

## 3. Step-by-Step Development

- Divide every development phase into small, manageable tasks.
- Work on only one approved task at a time.
- Ask for confirmation before moving to the next step.
- Do not skip steps.
- Do not make unrelated changes.
- Do not use autonomous or background agents without approval.

## 4. Communication and Education

The project members are software engineering students learning web development.

- Use simple, beginner-friendly explanations.
- Explain what each important section of code does.
- Explain why a particular approach is being used.
- Explain unfamiliar programming concepts.
- Do not overengineer solutions.
- Prioritize readability, simplicity, and maintainability.
- Ask one clear question at a time when gathering requirements.

## 5. Safety and Permissions

Always request explicit approval before:

- Creating, modifying, or deleting files.
- Installing or removing dependencies.
- Executing terminal commands.
- Modifying database tables or data.
- Changing Supabase settings or security policies.
- Performing Git commits, pushes, merges, or branch changes.
- Changing the project architecture.
- Accessing or modifying external services.

Never expose passwords, private API keys, or other sensitive information.

## 6. Progress Reporting

After every approved task, provide a detailed report containing:

1. Task completed.
2. Files created or modified.
3. Explanation of all changes.
4. Commands executed.
5. Dependencies installed.
6. Technical decisions and reasons.
7. Tests performed and their results.
8. Errors or potential risks.
9. Remaining tasks.
10. Recommended next step.

After presenting the report, stop and wait for explicit approval.

## 7. Documentation and Project Knowledge

- Use OKF Wiki to maintain project knowledge.
- Document approved requirements and technical decisions.
- Maintain a record of completed and pending tasks.
- Keep documentation consistent with the actual implementation.
- Do not mark unfinished or untested features as completed.
- Request approval before updating documentation.
- The OKF Wiki is the `bundle/` folder; its entry point is `bundle/index.md`. Keep entries short, do not repeat CLAUDE.md or README.md, and validate after edits (see README.md, "Project wiki").
- The wiki reaches `main` with the merge, so on a branch write it as it will read after the merge: never "waits for a pull request" or "commit left to the user" (see `bundle/decisions/branch-and-pull-request-workflow.md`).

## 8. Skills Usage

Use the installed Matt Pocock and Supabase skills when appropriate.

- Use Grill Me or Grill With Docs to clarify requirements.
- Use To Spec to prepare technical specifications.
- Use To Tickets to divide approved requirements into development tasks.
- Use Supabase skills for database and authentication guidance.
- Use testing skills to verify approved implementations.

Always explain which skill you intend to use and ask for approval before invoking it.

Skills must not override these approval requirements.

## 9. Technology Stack

- React
- TypeScript
- Vite
- Tailwind CSS
- ESLint
- Supabase
- Git and GitHub
- Playwright (scraper only), React Router, PaddleOCR via `ppu-paddle-ocr`, `barcode-detector` for reading barcodes (approved additions, see `bundle/decisions/stack-additions.md`)

Python is not part of the app: it is used only to validate the wiki and in throwaway tests in `spikes/`. OCR runs in JavaScript in the browser (see `bundle/decisions/ocr-engine.md`).

Do not introduce additional technologies without discussing them with the user first.

## 10. Mandatory Workflow

For every task, follow this workflow:

Understand → Ask Questions → Propose Plan → Wait for Approval → Implement Approved Step → Test → Report → Stop

Never move to the next task or phase without explicit user approval.

## 11. Mandatory Session Initialization

At the beginning of every new session:

1. Read and follow all instructions in CLAUDE.md.
2. Locate and read the project's OKF Wiki. Read only `bundle/index.md` at startup; open other wiki entries only when the task needs them. Do not read the whole wiki.
3. Review previous decisions, requirements, and development progress. Compare the merged pull requests (`git log` on `main`) with `bundle/tasks/`, and report any task the wiki shows as not merged.
4. Analyze the current project structure, installed technologies, dependencies, and available skills.
5. Identify the current development phase and the last approved task.
6. Provide a detailed report of the current project status.
7. Identify incomplete tasks, potential issues, and recommended next steps.
8. Ask the user what they want to work on next.

Do not modify files, install dependencies, execute terminal commands, or begin implementation without explicit user approval.

Do not automatically resume unfinished tasks from previous sessions.

Before ending an approved task, propose an OKF Wiki update containing:

- Completed tasks
- Current development phase
- Modified files
- Technical decisions
- Testing results
- Unresolved issues
- Pending tasks
- Recommended next steps

Request approval before updating the wiki.

Never proceed to another task or development phase without explicit user approval.

Always stop and wait for further instructions.



## 12. Agent skills

Configured with `setup-matt-pocock-skills` (skills never override the approval rules above).

### Issue tracker

Issues live in GitHub Issues (`elmalicina/Fening`), used through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default five labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root, created when terms and decisions are resolved. See `docs/agents/domain.md`.

## 13. Mandatory Team Git Workflow

GitHub branch protection is configured but **not enforced**, so these rules are followed by discipline. They apply to Claude and to every team member.

- Never push directly to `main`.
- Create a separate branch for each development task (for example `feature/login`).
- Submit changes only through pull requests.
- Every pull request needs at least one teammate's approval before merging.
- Never force push (no `--force`, no `--force-with-lease`).
- Never merge a pull request without explicit user approval. Claude never merges.

These rules add to section 5 (Git actions still need approval). See `bundle/decisions/branch-and-pull-request-workflow.md`.

## 14. Code layout and database changes

- Pages are in `src/pages/`, hooks and helpers in `src/lib/`, reusable components in `src/components/`. Form checks are in `src/lib/validation.ts`.
- The app imports these files from the scraper: `scrapers/lib/barcode.ts` (the barcode check), and `normalize.ts`, `brands.ts` and `size.ts` (receipt suggestions and New product fields). They must stay plain TypeScript with no Node.js imports, or the app build breaks.
- Database changes are SQL files in `supabase/migrations/`, applied with the Supabase CLI through `npx` (`npx supabase db push --remote`, after a `--dry-run` that must list only the new file). Never run a migration file by hand in the SQL Editor: the CLI keeps a migration history and would run it again. Tell the team before applying one. See `bundle/decisions/supabase-cli-migrations.md`.
- New tables are not exposed to the API automatically: add explicit `grant` statements, turn on RLS, and add a row to `bundle/process/rls-checklist.md` in the same ticket.
