import type { Brand } from './brands.ts';
import { normalizeText } from './normalize.ts';

export interface Suggestion {
  brand: string;
  spelling: string;
  products: number;
  examples: string[];
}

const SIZE = /(\d+(?:[.,]\d+)?)\s*(kg|gr|g|ml|cl|dl|l|lit|kom|kmd|pak)(?![a-zčćšžđ])/gi;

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

  const tails = new Map<string, Map<string, number>>();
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

  const texts = names.map((name) => ` ${normalizeText(name)} `);
  const suggestions: Suggestion[] = [];
  for (const [spelling, forms] of tails) {
    const seen = [...forms.values()].reduce((sum, n) => sum + n, 0);
    if (seen < 2) continue;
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

export function suggestionsToCsv(suggestions: Suggestion[], separator: ',' | ';' = ','): string {
  const lines = [['brand', 'spelling', 'products', 'examples']];
  for (const s of suggestions) lines.push([s.brand, s.spelling, String(s.products), s.examples.join(' | ')]);
  return '\uFEFF' + lines.map((line) => line.map(cell).join(separator)).join('\r\n') + '\r\n';
}
