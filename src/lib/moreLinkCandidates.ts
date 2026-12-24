// The Admin can search for any existing Product to link a new Product to (not
// only the few suggestions). This leaves out the Products the card already
// shows as suggestions and keeps the list short. It never asks Supabase, so
// it is easy to test (moreLinkCandidates.test.ts).

export function moreLinkCandidates<P extends { id: number }>(
  found: P[],
  alreadyShown: { id: number }[],
  limit: number,
): { products: P[]; hasMore: boolean } {
  const shown = new Set(alreadyShown.map((product) => product.id))
  const fresh = found.filter((product) => !shown.has(product.id))
  return { products: fresh.slice(0, limit), hasMore: fresh.length > limit }
}
