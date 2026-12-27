export type BarcodeCheck =
  | { valid: true; gtin14: string }
  | { valid: false; reason: string };

export function gtinCheckDigit(body: string): number {
  let sum = 0;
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
  const gtin13 = gtin14.slice(1);
  if (gtin14[0] === '0' && code.length >= 12 && (gtin13.startsWith('2') || gtin13.startsWith('02'))) {
    return { valid: false, reason: 'store-internal (restricted circulation) code' };
  }
  return { valid: true, gtin14 };
}

export function normalizeBarcode(input: unknown): string | null {
  const check = checkBarcode(input);
  return check.valid ? String(input).replace(/[\s-]/g, '') : null;
}
