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
