import type { Language } from './translate.ts'

// Names for lists the app creates by itself (ticket 11): "Lista bez imena 1",
// "Lista bez imena 2"... The User can rename them later.
// The name is saved in the database, so it is in Bosnian (the app's main
// language) and stays the same when the User switches to English.
// A plain function without Supabase, so it can be tested with npm test.

const PREFIX = 'Lista bez imena '

// The next free number: one more than the highest "Lista bez imena N" there is.
// Lists made before the app was in Bosnian are called "Unnamed list N"; they
// count too, so their numbers are not used again.
// Renamed lists do not count, so numbers are not reused while a list with
// that name still exists.
export function nextUnnamedName(existingNames: string[]): string {
  let highest = 0
  for (const name of existingNames) {
    const match = name.trim().match(/^(?:Lista bez imena|Unnamed list) (\d+)$/)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `${PREFIX}${highest + 1}`
}

// How a list name is shown. An automatic name ("Lista bez imena 3", or the
// older "Unnamed list 3") is shown in the app's language; a name the User
// typed is shown exactly as it is. The database is not changed.
export function showListName(name: string, language: Language): string {
  const match = name.trim().match(/^(?:Lista bez imena|Unnamed list) (\d+)$/)
  if (!match) return name
  return language === 'bs' ? `Lista bez imena ${match[1]}` : `Unnamed list ${match[1]}`
}
