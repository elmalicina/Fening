// Product name normalization: turns "MLIJEKO Dukat 3,8%mm 1l" into comparable pieces.

import { BRANDS, type Brand } from './brands.ts';

/** č/ć -> c, š -> s, ž -> z, đ -> dj (stores mix both spellings). */
export function foldDiacritics(s: string): string {
  return s.replace(/đ/g, 'dj').replace(/Đ/g, 'Dj').normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/**
 * Lowercase, no diacritics, decimal comma -> dot, punctuation -> spaces.
 * Keeps numbers like "2.8" and "2.8%" and packs like "5+1" in one piece.
 */
export function normalizeText(s: string): string {
  return foldDiacritics(s.toLowerCase())
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d)\s*\+\s*(\d)/g, '$1+$2')
    .replace(/%/g, '% ') // "2.8%m.m." -> "2.8% m.m."
    .replace(/[^a-z0-9.%+]+/g, ' ')
    .replace(/(?<!\d)\.|\.(?!\d)/g, ' ') // a dot that is not a decimal point
    .replace(/(?<!\d)\+|\+(?!\d)/g, ' ') // a "+" that is not "5+1"
    .replace(/\s+/g, ' ')
    .trim();
}

const UNITS = 'kg|grama|gr|g|litar|lit|l|ml|dl|cl';
// Sizes are compared separately (size.ts), so they are removed from the words.
const SIZE_PATTERNS = [
  /\b\d+\s*\/\s*1\b/g, // 10/1
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s*[x×*]\\s*\\d+(?:\\.\\d+)?\\s*(?:${UNITS})(?![a-z])`, 'g'), // 6 x 1.5 l
  new RegExp(`\\b\\d+(?:\\.\\d+)?\\s*(?:${UNITS}|kom[a-z]*)(?![a-z])`, 'g'), // 500 g, 1l, 10 kom
];

// Filler words that say nothing about which product it is.
const STOPWORDS = new Set(['m', 'mm', 'x', 'i', 's', 'sa', 'kom', 'komad', 'pak', 'kg']);

/**
 * Find a known brand in the name. Longest alias wins ("moja kravica" before "kravica").
 * `brands` is the list to look in: `npm run match` passes the `brands` table, the
 * local commands use the built-in list in brands.ts.
 */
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

/**
 * The "what is it" words of a name, without size, brand and filler words,
 * sorted and unique, so word order does not matter.
 * "Mlijeko Meggle 2.8% m.m. 1l" -> ["2.8%", "mlijeko"]
 */
export function nameTokens(name: string, brandAlias?: string | null): string[] {
  let text = foldDiacritics(name.toLowerCase()).replace(/(\d),(\d)/g, '$1.$2');
  for (const re of SIZE_PATTERNS) text = text.replace(re, ' ');
  const brandWords = new Set(brandAlias ? brandAlias.split(' ') : []);
  const words = normalizeText(text).split(' ').filter((w) => w && !STOPWORDS.has(w) && !brandWords.has(w));
  return [...new Set(words)].sort();
}

/**
 * Dice similarity of two word lists: 2 × shared / (size A + size B).
 * 1 = same words, 0 = nothing in common.
 */
export function diceSimilarity(a: string[], b: string[]): number {
  if (!a.length && !b.length) return 1;
  const setB = new Set(b);
  const shared = new Set(a.filter((w) => setB.has(w))).size;
  return (2 * shared) / (new Set(a).size + setB.size);
}
