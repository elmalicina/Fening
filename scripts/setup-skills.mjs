// setup-skills.mjs
// ------------------------------------------------------------------
// Makes the project's skills visible to Claude Code.
//
// The real skill files live in   .agents/skills   (committed to Git).
// Claude Code looks for skills in .claude/skills   (NOT committed).
//
// This script creates .claude/skills as a link that points to
// .agents/skills, so there is only ONE copy of every skill.
//   - Windows:       a "junction" (works without Administrator rights)
//   - macOS / Linux: a relative symbolic link (../.agents/skills)
//
// Safety rules:
//   - It never deletes or overwrites anything.
//   - If something is wrong, it explains the problem and how to fix it.
//
// It runs automatically after `npm install` (the "postinstall" script)
// and can be run by hand with `npm run setup:skills`.
// ------------------------------------------------------------------

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Find the project root from this file's location (scripts/ → project root),
// so the script works no matter which folder it is started from.
const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDir, '..')

const sourceDir = path.join(projectRoot, '.agents', 'skills') // real files
const linkPath = path.join(projectRoot, '.claude', 'skills') // the link

// When run by `npm install`, never fail the install: only print messages.
// When run by hand, a problem gives exit code 1 so it is easy to notice.
const isPostinstall = process.env.npm_lifecycle_event === 'postinstall'

function info(message) {
  console.log(`[skills] ${message}`)
}

function fail(message) {
  console.warn(`[skills] PROBLEM: ${message}`)
  console.warn('[skills] Nothing was deleted or changed. See "Troubleshooting" in README.md.')
  process.exitCode = isPostinstall ? 0 : 1
}

// Compare two real paths. Windows paths are not case-sensitive.
function samePath(a, b) {
  return process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b
}

// Count the skill folders (folders that contain a SKILL.md file).
function countSkills(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .filter((entry) => fs.existsSync(path.join(dir, entry.name, 'SKILL.md'))).length
}

// Check that the link exists, is a link, and points to .agents/skills.
// Returns true when everything is correct; otherwise reports the problem.
function verifyLink() {
  const stat = fs.lstatSync(linkPath, { throwIfNoEntry: false })

  if (!stat) {
    fail('.claude/skills does not exist.')
    return false
  }

  // lstat looks at the link itself (not where it points).
  // Node reports both symlinks and Windows junctions as symbolic links.
  if (!stat.isSymbolicLink()) {
    fail(
      '.claude/skills is a real folder, not a link. ' +
        'Move or rename it yourself, then run "npm run setup:skills" again.',
    )
    return false
  }

  const rawTarget = fs.readlinkSync(linkPath)

  // realpath follows the link. If the target is missing, the link is broken.
  let realTarget
  try {
    realTarget = fs.realpathSync(linkPath)
  } catch {
    fail(
      `.claude/skills is a broken link (it points to "${rawTarget}", which does not exist). ` +
        'Delete the .claude/skills link yourself, then run "npm run setup:skills" again.',
    )
    return false
  }

  const realSource = fs.realpathSync(sourceDir)
  if (!samePath(realTarget, realSource)) {
    fail(
      `.claude/skills points to the wrong folder ("${realTarget}"). ` +
        'Delete the .claude/skills link yourself, then run "npm run setup:skills" again.',
    )
    return false
  }

  info(`OK: .claude/skills → .agents/skills (${countSkills(linkPath)} skills found).`)
  return true
}

function main() {
  // 1. The real skills folder must exist.
  if (!fs.existsSync(sourceDir)) {
    fail('.agents/skills was not found, so there is nothing to link.')
    return
  }

  // 2. If something is already at .claude/skills, only check it.
  if (fs.lstatSync(linkPath, { throwIfNoEntry: false })) {
    info('.claude/skills already exists, checking it...')
    verifyLink()
    return
  }

  // 3. Otherwise create the link.
  fs.mkdirSync(path.dirname(linkPath), { recursive: true })

  if (process.platform === 'win32') {
    // Junctions need a full path; it is created on each computer, never committed.
    fs.symlinkSync(sourceDir, linkPath, 'junction')
  } else {
    // A relative link keeps working if the project folder is moved.
    fs.symlinkSync(path.join('..', '.agents', 'skills'), linkPath, 'dir')
  }
  info('Created link .claude/skills → .agents/skills')

  // 4. Check the new link before reporting success.
  verifyLink()
}

try {
  main()
} catch (error) {
  fail(`Unexpected error: ${error.message}`)
}
