// EAN / GTIN barcode validation.
//
// Valid lengths: GTIN-8 (EAN-8), GTIN-12 (UPC-A), GTIN-13 (EAN-13), GTIN-14.
// The last digit is a check digit computed from the others (GS1 "mod 10" rule).
// Barcodes are ALWAYS kept as strings: as a number, "0012345678905" would lose
// its leading zeros.
// Store article codes (Tropic "311407", Amko "112755") are NOT barcodes: they have
// the wrong length and are rejected here. Missing barcodes are never invented.

export type BarcodeCheck =
  | { valid: true; gtin14: string }
  | { valid: false; reason: string };

/** GS1 check digit for the digits WITHOUT the check digit. */
export function gtinCheckDigit(body: string): number {
  let sum = 0;
  // Walk from the right: weights 3, 1, 3, 1, ...
  for (let i = body.length - 1, weight = 3; i >= 0; i--, weight = 4 - weight) {
    sum += Number(body[i]) * weight;
  }
  return (10 - (sum % 10)) % 10;
}

export function checkBarcode(input: unknown): BarcodeCheck {
  if (input === null || input === undefined || input === '') return { valid: false, reason: 'missing' };
  if (typeof input !== 'string') return { valid: false, reason: 'not a string (barcodes must be strings to keep leading zeros)' };
  const code = input.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(code)) return { valid: false, reason: 'contains non-digits' };
  if (![8, 12, 13, 14].includes(code.length)) return { valid: false, reason: `wrong length ${code.length} (needs 8, 12, 13 or 14)` };
  if (/^0+$/.test(code)) return { valid: false, reason: 'all zeros' };
  if (gtinCheckDigit(code.slice(0, -1)) !== Number(code.at(-1))) return { valid: false, reason: 'wrong check digit' };
  const gtin14 = code.padStart(14, '0');
  // GS1 prefixes 020–029 and 200–299 are "restricted circulation": stores print them
  // themselves (e.g. weighed meat), so the same code means different things in different stores.
  const gtin13 = gtin14.slice(1);
  if (gtin14[0] === '0' && code.length >= 12 && (gtin13.startsWith('2') || gtin13.startsWith('02'))) {
    return { valid: false, reason: 'store-internal (restricted circulation) code' };
  }
  return { valid: true, gtin14 };
}

/** Clean, valid barcode (as given, without spaces) or null. */
export function normalizeBarcode(input: unknown): string | null {
  const check = checkBarcode(input);
  return check.valid ? String(input).replace(/[\s-]/g, '') : null;
}
