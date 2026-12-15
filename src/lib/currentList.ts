// Remembers which named list a User opened last (ticket 11). Search adds
// products to that list. Only the list's id is stored, in this browser
// (localStorage), one entry per account, so two people sharing a computer
// do not get each other's choice. The lists themselves stay in Supabase.

function storageKey(userId: string): string {
  return `fening.currentList.${userId}`
}

// null = nothing remembered yet (or the value was broken)
export function getCurrentListId(userId: string): number | null {
  try {
    const id = Number(localStorage.getItem(storageKey(userId)))
    return Number.isInteger(id) && id > 0 ? id : null
  } catch {
    return null
  }
}

export function setCurrentListId(userId: string, listId: number): void {
  try {
    localStorage.setItem(storageKey(userId), String(listId))
  } catch {
    // Storage is blocked: search then uses the newest list instead.
  }
}
