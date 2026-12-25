// Suggest brands for the products that have none (the Admin "Missing brands" list).
// Stores often write the brand last, after the size: "Cips original 40 gr Pringles".
// The words after the last size are the candidate. The result is a list for a person
// to check: the program cannot tell a brand from an ordinary word every time.
// Only plain functions here, no database (brand-suggest.test.ts); the command is
// scrapers/brands-suggest.ts.

import type { Brand } from './brands.ts';
import { normalizeText } from './normalize.ts';

export interface Suggestion {
  brand: string; // the name to add, written like it is in the store names
  spelling: string; // the spelling to look for, written the way names are compared
  products: number; // names that have the spelling as whole words: what `npm run match` will change
  examples: string[];
}

// A number with a unit: "40 gr", "0,33l", "5 kg", "14,4g".
const SIZE = /(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|cl|dl|l|lit|kom|kmd|pak)(?![a-zčćšžđ])/gi;

// Words that follow a size but say nothing about the brand.
const NOT_BRANDS = new Set([
  'mix',
  'gratis',
  'vp',
  'rinfuz',
  'kesa',
  'kesica',
  'vrecica',
  'kom',
  'komad',
  'pak',
  'pakovanje',
  'bez',
  'sa',
  'za',
  'i',
  'u',
  'bio',
  'extra',
  'ekstra',
  'classic',
  'original',
]);

const MAX_WORDS = 3;

function isBrandLike(spelling: string): boolean {
  const words = spelling.split(' ');
  if (words.length > MAX_WORDS) return false;
  if (words.every((word) => word.length <= 1)) return false;
  if (words.some((word) => /\d/.test(word))) return false;
  return !(words.length === 1 && NOT_BRANDS.has(words[0]));
}

/** "ŠTARK" -> "Štark"; a name that already has small letters stays as it is. */
function tidy(raw: string): string {
  const text = raw.replace(/^[\s.,;:\-–/&]+|[\s.,;:\-–/&]+$/g, '').replace(/\s+/g, ' ');
  if (text !== text.toLocaleUpperCase('bs')) return text;
  return text
    .split(' ')
    .map((word) => word.charAt(0) + word.slice(1).toLocaleLowerCase('bs'))
    .join(' ');
}

export function suggestBrands(names: string[], known: Brand[], options: { min?: number } = {}): Suggestion[] {
  const min = options.min ?? 2;
  const knownSpellings = new Set(known.flatMap((brand) => [normalizeText(brand.name), ...brand.aliases.map(normalizeText)]));

  // 1. What is written after the last size, and how it is written.
  const tails = new Map<string, Map<string, number>>(); // spelling -> written form -> times
  for (const name of names) {
    const text = name.replace(/,/g, ' ');
    let last: RegExpExecArray | null = null;
    for (const match of text.matchAll(SIZE)) last = match;
    if (!last) continue;
    const raw = text.slice(last.index + last[0].length);
    const spelling = normalizeText(raw);
    if (!spelling || !isBrandLike(spelling) || knownSpellings.has(spelling)) continue;
    const forms = tails.get(spelling) ?? new Map<string, number>();
    forms.set(tidy(raw), (forms.get(tidy(raw)) ?? 0) + 1);
    tails.set(spelling, forms);
  }

  // 2. Count the names that have it anywhere, as the matcher compares them.
  const texts = names.map((name) => ` ${normalizeText(name)} `);
  const suggestions: Suggestion[] = [];
  for (const [spelling, forms] of tails) {
    const seen = [...forms.values()].reduce((sum, n) => sum + n, 0);
    if (seen < 2) continue; // seen once: could be anything
    const hits: string[] = [];
    texts.forEach((text, index) => {
      if (text.includes(` ${spelling} `)) hits.push(names[index]);
    });
    if (hits.length < min) continue;
    const brand = [...forms].sort((a, b) => b[1] - a[1])[0][0];
    suggestions.push({ brand, spelling, products: hits.length, examples: hits.slice(0, 2) });
  }
  return suggestions.sort((a, b) => b.products - a.products || a.spelling.localeCompare(b.spelling));
}

function cell(value: string | number): string {
  const text = String(value);
  return /[;",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * The file for Excel: a UTF-8 mark (so č, ć, š, ž, đ stay), Windows line ends, and the separator
 * Excel uses on this computer: "," (English settings) or ";" (Bosnian settings).
 * A first line "sep=;" is not used: with it Excel ignores the UTF-8 mark and breaks the letters.
 */
export function suggestionsToCsv(suggestions: Suggestion[], separator: ',' | ';' = ','): string {
  const lines = [['brand', 'spelling', 'products', 'examples']];
  for (const s of suggestions) lines.push([s.brand, s.spelling, String(s.products), s.examples.join(' | ')]);
  return '\uFEFF' + lines.map((line) => line.map(cell).join(separator)).join('\r\n') + '\r\n';
}
