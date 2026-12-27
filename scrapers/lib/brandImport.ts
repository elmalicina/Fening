import { foldDiacritics, normalizeText } from './normalize.ts';

export const MAX_SPELLING_LENGTH = 60;
export const MAX_NAME_LENGTH = 60;

export interface ImportRow {
  line: number;
  brand: string;
  spelling: string;
}

export interface StoredBrandRow {
  id: number;
  name: string;
  aliases: string[];
}

export type SkipReason = 'already-there' | 'other-brand' | 'empty' | 'too-long' | 'name-too-long';

export interface Skipped {
  line: number;
  brand: string;
  spelling: string;
  reason: SkipReason;
  other?: string;
}

export interface ImportPlan {
  newBrands: { name: string; aliases: string[] }[];
  extraSpellings: { id: number; name: string; added: string[]; aliases: string[] }[];
  skipped: Skipped[];
}

const WINDOWS_1252 = new Map<string, number>();
for (let byte = 0; byte < 256; byte++) WINDOWS_1252.set(new TextDecoder('windows-1252').decode(Uint8Array.of(byte)), byte);

export function repairBrokenLetters(text: string): string | null {
  if (!/[ÃÅÄ][\u0080-\uFFFF]/.test(text)) return null;
  const bytes: number[] = [];
  for (const char of text) {
    const byte = char.charCodeAt(0) < 128 ? char.charCodeAt(0) : WINDOWS_1252.get(char);
    if (byte === undefined) return null;
    bytes.push(byte);
  }
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(bytes));
  } catch {
    return null;
  }
}

function readCells(text: string, separator: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"') quoted = true;
    else if (c === separator) {
      row.push(cell);
      cell = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

export function parseBrandCsv(text: string): { rows: ImportRow[]; problems: string[]; repaired: boolean } {
  const repairedText = repairBrokenLetters(text.replace(/^\uFEFF/, ''));
  const repaired = repairedText !== null;
  const withoutMark = repairedText ?? text.replace(/^\uFEFF/, '');
  const hint = /^sep=(.)(?:\r\n|\n|\r)/i.exec(withoutMark);
  const clean = hint ? withoutMark.slice(hint[0].length) : withoutMark;
  const skipped = hint ? 1 : 0;
  const header = clean.split(/\r\n|\n|\r/, 1)[0];
  const separator = hint ? hint[1] : header.split(';').length >= header.split(',').length ? ';' : ',';
  const lines = readCells(clean, separator);

  const names = (lines[0] ?? []).map((name) => name.trim().toLowerCase());
  const brandAt = names.indexOf('brand');
  const spellingAt = names.indexOf('spelling');
  if (brandAt < 0 || spellingAt < 0) {
    return { rows: [], problems: ['the first line must have the columns "brand" and "spelling"'], repaired };
  }

  const rows: ImportRow[] = [];
  const problems: string[] = [];
  lines.forEach((cells, index) => {
    if (index === 0 || cells.every((cell) => cell.trim() === '')) return;
    const line = index + 1 + skipped;
    const brand = (cells[brandAt] ?? '').trim();
    if (!brand) {
      problems.push(`line ${line}: the brand is empty`);
      return;
    }
    rows.push({ line, brand, spelling: (cells[spellingAt] ?? '').trim() || brand });
  });
  return { rows, problems, repaired };
}

const nameKey = (name: string) =>
  foldDiacritics(name.toLowerCase())
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

export function planBrandImport(rows: ImportRow[], stored: StoredBrandRow[]): ImportPlan {
  const owner = new Map<string, string>();
  const byName = new Map<string, { id?: number; name: string; aliases: string[]; added: string[]; fresh: boolean }>();
  for (const brand of stored) {
    const aliases = brand.aliases.map(normalizeText);
    for (const alias of aliases) if (!owner.has(alias)) owner.set(alias, brand.name);
    byName.set(nameKey(brand.name), { id: brand.id, name: brand.name, aliases: [...brand.aliases], added: [], fresh: false });
  }

  const skipped: Skipped[] = [];
  const order: string[] = [];
  for (const { line, brand, spelling } of rows) {
    const skip = (reason: SkipReason, other?: string) => skipped.push({ line, brand, spelling, reason, ...(other ? { other } : {}) });
    const key = nameKey(brand);
    const text = normalizeText(spelling);
    if (!key || !text) {
      skip('empty');
      continue;
    }
    if ([...brand].length > MAX_NAME_LENGTH) {
      skip('name-too-long');
      continue;
    }
    if ([...text].length > MAX_SPELLING_LENGTH) {
      skip('too-long');
      continue;
    }

    let target = byName.get(key);
    const known = owner.get(text);
    if (known !== undefined) {
      if (target && nameKey(known) === nameKey(target.name)) {
        skip('already-there');
        continue;
      }
      skip('other-brand', known);
      continue;
    }
    if (!target) {
      const ownName = normalizeText(brand);
      if (ownName !== text && owner.has(ownName)) {
        skip('other-brand', owner.get(ownName));
        continue;
      }
      target = { name: brand.trim(), aliases: [], added: [], fresh: true };
      byName.set(key, target);
      order.push(key);
      if (ownName !== text) {
        target.aliases.push(ownName);
        owner.set(ownName, target.name);
      }
    }
    target.aliases.push(text);
    target.added.push(text);
    owner.set(text, target.name);
  }

  const plan: ImportPlan = { newBrands: [], extraSpellings: [], skipped };
  for (const key of order) {
    const brand = byName.get(key)!;
    plan.newBrands.push({ name: brand.name, aliases: brand.aliases });
  }
  for (const brand of stored) {
    const entry = byName.get(nameKey(brand.name))!;
    if (entry.added.length > 0) plan.extraSpellings.push({ id: brand.id, name: brand.name, added: entry.added, aliases: entry.aliases });
  }
  return plan;
}
