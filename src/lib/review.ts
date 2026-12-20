// Helping an Admin review a submitted price (ticket 14): is it far away from
// what the same Product costs at other Stores? Then it may be a typo
// (18.90 instead of 1.89) or the wrong Product.
//
// A pure function, so it can be tested with node:test. It only warns; the
// Admin always decides.

// "Far away" means less than half of the cheapest other price, or more than
// twice the most expensive one. Sales rarely go below half, and no Store
// charges double what another does for the exact same Product.
export const TOO_LOW_FACTOR = 0.5
export const TOO_HIGH_FACTOR = 2

export type PriceWarning = 'much-lower' | 'much-higher' | null

// submitted: the price the User sent. others: the current prices of the same
// Product at other Stores (empty = nothing to compare with, so no warning).
export function priceWarning(submitted: number, others: number[]): PriceWarning {
  if (others.length === 0) return null
  if (submitted < Math.min(...others) * TOO_LOW_FACTOR) return 'much-lower'
  if (submitted > Math.max(...others) * TOO_HIGH_FACTOR) return 'much-higher'
  return null
}

// The receipt a submission came from (ticket 17)
export type ReceiptInfo = {
  id: number
  photoPath: string | null // null once the photo is deleted
}

// What the review queue shows together: the lines of one receipt, or one
// submission that was sent without a receipt.
export type QueueGroup<S> = { receipt: ReceiptInfo | null; submissions: S[] }

// Puts the lines of the same receipt together, so the Admin opens its photo
// once. The order stays the same: a receipt takes the place of its first line.
export function groupByReceipt<S extends { receipt: ReceiptInfo | null }>(submissions: S[]): QueueGroup<S>[] {
  const groups: QueueGroup<S>[] = []
  for (const submission of submissions) {
    const { receipt } = submission
    const group = receipt && groups.find((g) => g.receipt?.id === receipt.id)
    if (group) group.submissions.push(submission)
    else groups.push({ receipt, submissions: [submission] })
  }
  return groups
}
