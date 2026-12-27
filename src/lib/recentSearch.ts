export type RecentSearch = { kind: 'text'; value: string } | { kind: 'category'; value: string }

function storageKey(userId: string): string {
  return `fening.recentSearch.${userId}`
}

export function getRecentSearch(userId: string): RecentSearch | null {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey(userId)) ?? 'null')
    if (
      typeof saved === 'object' &&
      saved !== null &&
      'kind' in saved &&
      'value' in saved &&
      (saved.kind === 'text' || saved.kind === 'category') &&
      typeof saved.value === 'string' &&
      saved.value.trim() !== ''
    ) {
      return { kind: saved.kind, value: saved.value }
    }
    return null
  } catch {
    return null
  }
}

export function saveRecentSearch(userId: string, search: RecentSearch): void {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(search))
  } catch {}
}

export function recentSearchLink(search: RecentSearch): string {
  return search.kind === 'text'
    ? `/search?q=${encodeURIComponent(search.value)}`
    : `/search?category=${encodeURIComponent(search.value)}`
}
