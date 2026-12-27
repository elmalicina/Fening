export function moreLinkCandidates<P extends { id: number }>(
  found: P[],
  alreadyShown: { id: number }[],
  limit: number,
): { products: P[]; hasMore: boolean } {
  const shown = new Set(alreadyShown.map((product) => product.id))
  const fresh = found.filter((product) => !shown.has(product.id))
  return { products: fresh.slice(0, limit), hasMore: fresh.length > limit }
}
