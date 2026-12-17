// The Guest list: one temporary shopping list kept in the browser tab
// (sessionStorage), never in Supabase. It holds exact Products and
// quantities, and no prices.
//
// sessionStorage survives a page refresh, but the browser deletes it when
// the tab is closed, so a Guest's list lasts one session (decided in
// ticket 11). Each tab has its own list. To keep a list, a Guest logs in.
//
// The functions that change the list never change the old list: they return
// a new one. React needs this to notice that something changed.

// One item on the list. A small copy of the Product is kept, so the list can
// be shown without asking Supabase. Product ids never change (the matcher
// keeps them stable), so later tickets can use productId to compare prices.
export type GuestListItem = {
  productId: number
  name: string
  brand: string | null
  sizeLabel: string | null
  variant: string // the comparison group, e.g. "Mlijeko 2.8% · trajno (UHT)"
  quantity: number
}

// What is needed to add a Product: everything except the quantity.
export type NewGuestListItem = Omit<GuestListItem, 'quantity'>

export const MAX_QUANTITY = 99

// The name of the box in sessionStorage. "v1": if the format ever changes,
// a new name keeps old, differently shaped data from being read.
export const STORAGE_KEY = 'fening.guestList.v1'

// Adds the Product with quantity 1, or adds 1 if it is already on the list.
export function addProduct(items: GuestListItem[], product: NewGuestListItem): GuestListItem[] {
  const existing = items.find((item) => item.productId === product.productId)
  if (existing) return setQuantity(items, product.productId, existing.quantity + 1)
  return [...items, { ...product, quantity: 1 }]
}

// Sets a new quantity, kept between 1 and MAX_QUANTITY.
// To go below 1, the item is removed with removeItem instead.
export function setQuantity(
  items: GuestListItem[],
  productId: number,
  quantity: number,
): GuestListItem[] {
  const safe = Math.min(Math.max(Math.round(quantity), 1), MAX_QUANTITY)
  return items.map((item) => (item.productId === productId ? { ...item, quantity: safe } : item))
}

export function removeItem(items: GuestListItem[], productId: number): GuestListItem[] {
  return items.filter((item) => item.productId !== productId)
}

// Reads the list saved in this tab. Anything that does not look like a
// list item (for example data changed by hand) is skipped, so a broken
// sessionStorage value never crashes the app.
export function loadGuestList(): GuestListItem[] {
  try {
    // Before ticket 11 the list was kept in localStorage, which never expires.
    // Delete that old copy, so no Guest list stays in the browser for good.
    localStorage.removeItem(STORAGE_KEY)
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isGuestListItem) : []
  } catch {
    return []
  }
}

// The name of the message sent when the list in this tab changed.
export const CHANGED_EVENT = 'fening:guest-list-changed'

// Saves the list and tells the other parts of the page that it changed. When
// nothing is different it does nothing, so two parts of the page that keep
// telling each other about the list cannot go round in circles.
export function saveGuestList(items: GuestListItem[]): void {
  try {
    const text = JSON.stringify(items)
    if (sessionStorage.getItem(STORAGE_KEY) === text) return
    sessionStorage.setItem(STORAGE_KEY, text)
    window.dispatchEvent(new Event(CHANGED_EVENT))
  } catch {
    // Storage is full or blocked by the browser: the list still works until
    // the page is closed, it is only not remembered.
  }
}

function isGuestListItem(value: unknown): value is GuestListItem {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return (
    Number.isInteger(item.productId) &&
    typeof item.name === 'string' &&
    (item.brand === null || typeof item.brand === 'string') &&
    (item.sizeLabel === null || typeof item.sizeLabel === 'string') &&
    typeof item.variant === 'string' &&
    Number.isInteger(item.quantity) &&
    (item.quantity as number) >= 1 &&
    (item.quantity as number) <= MAX_QUANTITY
  )
}
