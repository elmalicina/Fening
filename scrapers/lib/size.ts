// Package size from a product name, e.g. "Mlijeko 2.8% 0,5l" -> 500 ml.
// parseSize keeps the exact rules of the original build.js (same qty/unit/label),
// and adds a canonical form used for exact product matching.

const num = (s: string) => parseFloat(String(s).replace(',', '.'));
type Base = 'kg' | 'l';
const UNIT: Record<string, [Base, number]> = {
  kg: ['kg', 1], g: ['kg', 1e-3], gr: ['kg', 1e-3], grama: ['kg', 1e-3],
  l: ['l', 1], lit: ['l', 1], litar: ['l', 1], ml: ['l', 1e-3], dl: ['l', 0.1], cl: ['l', 0.01],
};
const U = '(kg|grama|gr|g|litar|lit|l|ml|dl|cl)';

const round3 = (x: number) => Math.round(x * 1000) / 1000;

// 0.5 kg -> "500 g", 1.5 l -> "1.5 l": one label per real size, whatever the store wrote
const fmt = (qty: number, base: Base) =>
  qty < 1 ? `${round3(qty * 1000)} ${base === 'kg' ? 'g' : 'ml'}` : `${round3(qty)} ${base}`;

export interface PackageSize {
  /** Total amount in kg, l or pieces. Used for the price per kg / l / piece. */
  qty: number;
  unit: 'kg' | 'l' | 'kom';
  /** Human label, e.g. "500 g", "6 × 1.5 l", "10 kom", "po kg". */
  label: string;
  /** Canonical form for matching: number of items in the pack (1 = single item). */
  packCount: number;
  /** Canonical form: amount of ONE item in grams, millilitres or pieces. 0.5 kg -> 500 g. */
  each: number;
  eachUnit: 'g' | 'ml' | 'kom';
  /** Sold by weight ("po kg"): the real amount is unknown. */
  variableWeight: boolean;
}

const toSmall = (base: Base, x: number) => ({ each: round3(x * 1000), eachUnit: base === 'kg' ? ('g' as const) : ('ml' as const) });

/** Package size from the product name (uom = store unit of measure, e.g. Amko's "kg"). */
export function parseSize(name: string, uom?: string): PackageSize | undefined {
  const n = name.replace(/\d+(?:[.,]\d+)?\s*%/g, ' '); // drop "2.8%" so it isn't read as a size
  let m = n.match(/\b(\d+)\s*\/\s*1\b/); // "10/1" = 10 pieces (eggs, buns) – before "53-63 g" egg weights
  if (m) return pieces(+m[1]);
  m = n.match(new RegExp(`(\\d+)\\s*[x×*]\\s*(\\d+(?:[.,]\\d+)?)\\s*${U}\\b`, 'i'));
  if (m) {
    const [base, f] = UNIT[m[3].toLowerCase()];
    const each = num(m[2]) * f;
    return { qty: +m[1] * each, unit: base, label: `${m[1]} × ${fmt(each, base)}`, packCount: +m[1], ...toSmall(base, each), variableWeight: false };
  }
  const all = [...n.matchAll(new RegExp(`(\\d+(?:[.,]\\d+)?)\\s*${U}(?![a-zčćšđž])`, 'gi'))];
  if (all.length) {
    m = all[all.length - 1];
    const [base, f] = UNIT[m[2].toLowerCase()];
    const qty = num(m[1]) * f;
    return { qty, unit: base, label: fmt(qty, base), packCount: 1, ...toSmall(base, qty), variableWeight: false };
  }
  m = n.match(/(\d+)\s*(?:kom\w*|jaja)/i);
  if (m) return pieces(+m[1]);
  if (/,\s*kg\b|\bkg$/i.test(name) || uom === 'kg') {
    return { qty: 1, unit: 'kg', label: 'po kg', packCount: 1, each: 1000, eachUnit: 'g', variableWeight: true };
  }
  return undefined;
}

function pieces(count: number): PackageSize {
  return { qty: count, unit: 'kom', label: `${count} kom`, packCount: 1, each: count, eachUnit: 'kom', variableWeight: false };
}

/** Short text key of a size for matching, e.g. "1x500g", "6x1500ml", "1x10kom", "per-kg". */
export function sizeKey(size: PackageSize | undefined): string | null {
  if (!size) return null;
  if (size.variableWeight) return 'per-kg';
  return `${size.packCount}x${size.each}${size.eachUnit}`;
}
