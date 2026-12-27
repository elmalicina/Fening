export type GuestListItem = {
  productId: number
  name: string
  brand: string | null
  sizeLabel: string | null
  variant: string
  quantity: number
}

export type NewGuestListItem = Omit<GuestListItem, 'quantity'>

export const MAX_QUANTITY = 99

export const STORAGE_KEY = 'fening.guestList.v1'

export function addProduct(items: GuestListItem[], product: NewGuestListItem): GuestListItem[] {
  const existing = items.find((item) => item.productId === product.productId)
  if (existing) return setQuantity(items, product.productId, existing.quantity + 1)
  return [...items, { ...product, quantity: 1 }]
}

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

export function loadGuestList(): GuestListItem[] {
  try {
    localStorage.removeItem(STORAGE_KEY)
    const saved: unknown = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(saved) ? saved.filter(isGuestListItem) : []
  } catch {
    return []
  }
}

export const CHANGED_EVENT = 'fening:guest-list-changed'

export function saveGuestList(items: GuestListItem[]): void {
  try {
    const text = JSON.stringify(items)
    if (sessionStorage.getItem(STORAGE_KEY) === text) return
    sessionStorage.setItem(STORAGE_KEY, text)
    window.dispatchEvent(new Event(CHANGED_EVENT))
  } catch {}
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
