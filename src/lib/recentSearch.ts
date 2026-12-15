// Remembers a logged-in User's latest search, so the home page can offer it
// again. Kept only in this browser (localStorage), one entry per account, the
// same way currentList.ts remembers the last list. Nothing goes to Supabase.

// What was searched: typed words, or a category button
export type RecentSearch = { kind: 'text'; value: string } | { kind: 'category'; value: string }

function storageKey(userId: string): string {
  return `fening.recentSearch.${userId}`
}

// null = nothing remembered yet (or the value was broken)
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
  } catch {
    // Storage is blocked: the home page just shows no latest search.
  }
}

// The Search page address for a remembered search
export function recentSearchLink(search: RecentSearch): string {
  return search.kind === 'text'
    ? `/search?q=${encodeURIComponent(search.value)}`
    : `/search?category=${encodeURIComponent(search.value)}`
}
