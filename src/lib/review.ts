export const TOO_LOW_FACTOR = 0.5
export const TOO_HIGH_FACTOR = 2

export type PriceWarning = 'much-lower' | 'much-higher' | null

export function priceWarning(submitted: number, others: number[]): PriceWarning {
  if (others.length === 0) return null
  if (submitted < Math.min(...others) * TOO_LOW_FACTOR) return 'much-lower'
  if (submitted > Math.max(...others) * TOO_HIGH_FACTOR) return 'much-higher'
  return null
}

export type ReceiptInfo = {
  id: number
  photoPath: string | null
}

export type QueueGroup<S> = { receipt: ReceiptInfo | null; submissions: S[] }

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
