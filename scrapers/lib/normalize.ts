import { BRANDS, type Brand } from './brands.ts';

export function foldDiacritics(s: string): string {
  return s.replace(/đ/g, 'dj').replace(/Đ/g, 'Dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export function normalizeText(s: string): string {
  return foldDiacritics(s.toLowerCase())
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d)\s*\+\s*(\d)/g, '$1+$2')
    .replace(/%/g, '% ')
    .replace(/[^a-z0-9.%+]+/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ')
    .replace(/(?<!\d)\+|\+(?!\d)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const UNITS = 'kg|grama|gr|g|litar|lit|l|ml|dl|cl';
const SIZE_PATTERNS = [
  /\b\d+\s*\/\s*1\b/g,
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s*[x×*]\\s*\\d+(?:\\.\\d+)?\\s*(?:${UNITS})(?![a-z])`, 'g'),
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s*(?:${UNITS}|kom[a-z]*)(?![a-z])`, 'g'),
];

const STOPWORDS = new Set(['m', 'mm', 'x', 'i', 's', 'sa', 'kom', 'komad', 'pak', 'kg']);

export function detectBrand(name: string, brands: Brand[] = BRANDS): { name: string; alias: string } | null {
  const text = ` ${normalizeText(name)} `;
  let best: { name: string; alias: string } | null = null;
  for (const brand of brands) {
    for (const alias of brand.aliases) {
      if (text.includes(` ${alias} `) && (!best || alias.length > best.alias.length)) best = { name: brand.name, alias };
    }
  }
  return best;
}

export function nameTokens(name: string, brandAlias?: string | null): string[] {
  let text = foldDiacritics(name.toLowerCase()).replace(/(\d),(\d)/g, '$1.$2');
  for (const re of SIZE_PATTERNS) text = text.replace(re, ' ');
  const brandWords = new Set(brandAlias ? brandAlias.split(' ') : []);
  const words = normalizeText(text).split(' ').filter((w) => w && !STOPWORDS.has(w) && !brandWords.has(w));
  return [...new Set(words)].sort();
}

export function diceSimilarity(a: string[], b: string[]): number {
  if (!a.length && !b.length) return 1;
  const setB = new Set(b);
  const shared = new Set(a.filter((w) => setB.has(w))).size;
  return (2 * shared) / (new Set(a).size + setB.size);
}
