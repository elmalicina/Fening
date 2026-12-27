const num = (s: string) => parseFloat(String(s).replace(',', '.'));
type Base = 'kg' | 'l';
const UNIT: Record<string, [Base, number]> = {
  kg: ['kg', 1], g: ['kg', 1e-3], gr: ['kg', 1e-3], grama: ['kg', 1e-3],
  l: ['l', 1], lit: ['l', 1], litar: ['l', 1], ml: ['l', 1e-3], dl: ['l', 0.1], cl: ['l', 0.01],
};
const U = '(kg|grama|gr|g|litar|lit|l|ml|dl|cl)';

const round3 = (x: number) => Math.round(x * 1000) / 1000;

const fmt = (qty: number, base: Base) =>
  qty < 1 ? `${round3(qty * 1000)} ${base === 'kg' ? 'g' : 'ml'}` : `${round3(qty)} ${base}`;

export interface PackageSize {
  qty: number;
  unit: 'kg' | 'l' | 'kom';
  label: string;
  packCount: number;
  each: number;
  eachUnit: 'g' | 'ml' | 'kom';
  variableWeight: boolean;
}

const toSmall = (base: Base, x: number) => ({ each: round3(x * 1000), eachUnit: base === 'kg' ? ('g' as const) : ('ml' as const) });

export function parseSize(name: string, uom?: string): PackageSize | undefined {
  const n = name.replace(/\d+(?:[.,]\d+)?\s*%/g, ' ');
  let m = n.match(/\b(\d+)\s*\/\s*1\b/);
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

export function sizeKey(size: PackageSize | undefined): string | null {
  if (!size) return null;
  if (size.variableWeight) return 'per-kg';
  return `${size.packCount}x${size.each}${size.eachUnit}`;
}
