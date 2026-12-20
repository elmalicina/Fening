// Ticket 17: works out the size of a shrunk photo. It is separate from
// receiptPhoto.ts, which needs a browser, so it can be tested in Node.js.

// The size that fits in a square of `max` pixels, with the same proportions.
// A photo that already fits is not made bigger.
export function fitWithin(width: number, height: number, max: number): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height))
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}
