// Names for lists the app creates by itself (ticket 11): "Unnamed list 1",
// "Unnamed list 2"... The User can rename them later.
// A plain function without Supabase, so it can be tested with npm test.

const PREFIX = 'Unnamed list '

// The next free number: one more than the highest "Unnamed list N" there is.
// Renamed lists do not count, so numbers are not reused while a list with
// that name still exists.
export function nextUnnamedName(existingNames: string[]): string {
  let highest = 0
  for (const name of existingNames) {
    const match = name.trim().match(/^Unnamed list (\d+)$/)
    if (match) highest = Math.max(highest, Number(match[1]))
  }
  return `${PREFIX}${highest + 1}`
}
