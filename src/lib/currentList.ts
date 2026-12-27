function storageKey(userId: string): string {
  return `fening.currentList.${userId}`
}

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
  } catch {}
}
