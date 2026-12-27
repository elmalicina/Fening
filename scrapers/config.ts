import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRAPER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(SCRAPER_DIR, 'data');
export const MAPPINGS_FILE = path.join(SCRAPER_DIR, 'mappings', 'confirmed.json');

export function resolveOutDir(out?: string): string {
  if (!out) return DATA_DIR;
  const dir = path.resolve(DATA_DIR, out);
  const rel = path.relative(DATA_DIR, dir);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`--out must be a folder inside scrapers/data, got "${out}"`);
  }
  return dir;
}

export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36';

export interface HttpSettings {
  timeoutMs: number;
  maxAttempts: number;
  retryBaseMs: number;
  delayMs: number;
}

export const HTTP: HttpSettings = {
  timeoutMs: 20_000,
  maxAttempts: 3,
  retryBaseMs: 2_000,
  delayMs: 1_500,
};

export const IMAGES = { workers: 2, pauseMs: 300 };

export const MAX_PAGES_PER_CATEGORY = 100;

export interface MatchThresholds {
  autoMatch: number;
  review: number;
}

export const MATCH_THRESHOLDS: MatchThresholds = { autoMatch: 0.9, review: 0.7 };

export function validateThresholds(t: MatchThresholds): MatchThresholds {
  const ok = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
  if (!ok(t.autoMatch) || !ok(t.review)) throw new Error('Match thresholds must be numbers between 0 and 1');
  if (t.review >= t.autoMatch) throw new Error('Match threshold "review" must be lower than "autoMatch"');
  return t;
}
