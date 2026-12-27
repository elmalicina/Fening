export const OUTDATED_AFTER_DAYS = 7

export type Store = {
  id: string
  name: string
}

export type CompareItem = {
  productId: number
  name: string
  quantity: number
}

export type ListingPrice = {
  listingId: number
  storeId: string
  productId: number
  price: number
  regularPrice: number | null
  onSale: boolean
  saleValidTo: string | null
  inStock: boolean | null
  checkedAt: string
}

export type BreakdownLine = {
  productId: number
  name: string
  quantity: number
  unitPrice: number
  subtotal: number
  onSale: boolean
  inStock: boolean | null
  checkedAt: string
  ageDays: number
  outdated: boolean
}

export type StoreBreakdown = {
  store: Store
  lines: BreakdownLine[]
  missing: CompareItem[]
  total: number
  complete: boolean
  cheapest: boolean
  verifiedAt: string | null
}

export type CompareInput = {
  items: CompareItem[]
  prices: ListingPrice[]
  stores: Store[]
  today: string
  outdatedAfterDays?: number
}

export function compareStores({
  items,
  prices,
  stores,
  today,
  outdatedAfterDays = OUTDATED_AFTER_DAYS,
}: CompareInput): StoreBreakdown[] {
  if (items.length === 0) return []

  const breakdowns = stores.map((store) => {
    const lines: BreakdownLine[] = []
    const missing: CompareItem[] = []

    for (const item of items) {
      const offer = bestOffer(prices, store.id, item.productId, today)
      if (!offer) {
        missing.push(item)
        continue
      }
      const ageDays = daysBetween(offer.listing.checkedAt, today)
      lines.push({
        productId: item.productId,
        name: item.name,
        quantity: item.quantity,
        unitPrice: offer.unitPrice,
        subtotal: fromCents(toCents(offer.unitPrice) * item.quantity),
        onSale: offer.onSale,
        inStock: offer.listing.inStock,
        checkedAt: offer.listing.checkedAt,
        ageDays,
        outdated: ageDays > outdatedAfterDays,
      })
    }

    const totalCents = lines.reduce((sum, line) => sum + toCents(line.subtotal), 0)
    return {
      store,
      lines,
      missing,
      total: fromCents(totalCents),
      complete: missing.length === 0,
      cheapest: false,
      verifiedAt: lines.length > 0 ? lines.map((line) => line.checkedAt).sort()[0] : null,
    }
  })

  breakdowns.sort(
    (a, b) =>
      Number(b.complete) - Number(a.complete) ||
      a.missing.length - b.missing.length ||
      a.total - b.total ||
      a.store.name.localeCompare(b.store.name),
  )

  const completeTotals = breakdowns.filter((b) => b.complete).map((b) => b.total)
  const lowest = Math.min(...completeTotals)
  for (const breakdown of breakdowns) {
    breakdown.cheapest = breakdown.complete && breakdown.total === lowest
  }

  return breakdowns
}

export type SplitStore = {
  store: Store
  lines: BreakdownLine[]
  subtotal: number
}

export type SplitSuggestion = {
  stores: SplitStore[]
  unavailable: CompareItem[]
  total: number
  baseStore: Store | null
  baseTotal: number | null
  saving: number | null
}

export function splitAcrossStores(input: CompareInput): SplitSuggestion | null {
  const { prices, stores, today } = input
  const sold = (item: CompareItem) => prices.some((p) => p.productId === item.productId)
  const items = input.items.filter(sold)
  const unavailable = input.items.filter((item) => !sold(item))

  const base = compareStores({ ...input, items }).find((breakdown) => breakdown.cheapest)

  const boughtAt = new Map<string, BreakdownLine[]>()
  for (const item of items) {
    const offers = stores.flatMap((store) => {
      const offer = bestOffer(prices, store.id, item.productId, today)
      return offer ? [{ store, offer }] : []
    })
    offers.sort(
      (a, b) =>
        a.offer.unitPrice - b.offer.unitPrice ||
        Number(b.store.id === base?.store.id) - Number(a.store.id === base?.store.id) ||
        a.store.name.localeCompare(b.store.name),
    )
    const cheapest = offers[0]
    const lines = boughtAt.get(cheapest.store.id) ?? []
    lines.push(toLine(item, cheapest.offer, today, input.outdatedAfterDays ?? OUTDATED_AFTER_DAYS))
    boughtAt.set(cheapest.store.id, lines)
  }

  const splitStores = [...boughtAt].map(([storeId, lines]) => ({
    store: stores.find((store) => store.id === storeId)!,
    lines,
    subtotal: sumLines(lines),
  }))
  splitStores.sort((a, b) => a.store.name.localeCompare(b.store.name))
  const total = fromCents(splitStores.reduce((sum, s) => sum + toCents(s.subtotal), 0))
  if (splitStores.length === 0) return null
  if (base && toCents(base.total) - toCents(total) <= 0) return null

  return {
    stores: splitStores,
    unavailable,
    total,
    baseStore: base?.store ?? null,
    baseTotal: base?.total ?? null,
    saving: base ? fromCents(toCents(base.total) - toCents(total)) : null,
  }
}

function toLine(
  item: CompareItem,
  offer: NonNullable<ReturnType<typeof bestOffer>>,
  today: string,
  outdatedAfterDays: number,
): BreakdownLine {
  const ageDays = daysBetween(offer.listing.checkedAt, today)
  return {
    productId: item.productId,
    name: item.name,
    quantity: item.quantity,
    unitPrice: offer.unitPrice,
    subtotal: fromCents(toCents(offer.unitPrice) * item.quantity),
    onSale: offer.onSale,
    inStock: offer.listing.inStock,
    checkedAt: offer.listing.checkedAt,
    ageDays,
    outdated: ageDays > outdatedAfterDays,
  }
}

function sumLines(lines: BreakdownLine[]): number {
  return fromCents(lines.reduce((sum, line) => sum + toCents(line.subtotal), 0))
}

export function priceToday(
  listing: ListingPrice,
  today: string,
): { unitPrice: number; onSale: boolean } {
  const saleEnded = listing.onSale && listing.saleValidTo !== null && listing.saleValidTo < today
  if (saleEnded && listing.regularPrice !== null) {
    return { unitPrice: listing.regularPrice, onSale: false }
  }
  return { unitPrice: listing.price, onSale: listing.onSale && !saleEnded }
}

export function bestOffer(prices: ListingPrice[], storeId: string, productId: number, today: string) {
  const offers = prices
    .filter((listing) => listing.storeId === storeId && listing.productId === productId)
    .map((listing) => ({ listing, ...priceToday(listing, today) }))

  offers.sort(
    (a, b) =>
      Number(a.listing.inStock === false) - Number(b.listing.inStock === false) ||
      a.unitPrice - b.unitPrice,
  )
  return offers[0]
}

export function daysBetween(from: string, to: string): number {
  const DAY = 24 * 60 * 60 * 1000
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY)
}

function toCents(km: number): number {
  return Math.round(km * 100)
}

function fromCents(cents: number): number {
  return cents / 100
}
