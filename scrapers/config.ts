// Central settings for the scraper: folders, politeness limits and matching thresholds.
//
// Paths are built from this file's own location (import.meta.url), NOT from the
// folder you run the command in. So `npm run scrape` from the repo root and
// `node scrape.ts` from inside scrapers/ both write to scrapers/data/.
// path.join() also picks the right separator on Windows (\) and macOS (/).

import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCRAPER_DIR = path.dirname(fileURLToPath(import.meta.url));
export const DATA_DIR = path.join(SCRAPER_DIR, 'data');
export const MAPPINGS_FILE = path.join(SCRAPER_DIR, 'mappings', 'confirmed.json');

/**
 * Output folder for a run. Default: scrapers/data.
 * `--out=live-check` gives scrapers/data/live-check. Anything that would point
 * outside scrapers/data (for example "../src") is refused, so a typo can never
 * overwrite application files.
 */
export function resolveOutDir(out?: string): string {
  if (!out) return DATA_DIR;
  const dir = path.resolve(DATA_DIR, out);
  const rel = path.relative(DATA_DIR, dir);
  if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error(`--out must be a folder inside scrapers/data, got "${out}"`);
  }
  return dir;
}

// Browser-like User-Agent the original scraper used (kept for compatibility).
export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36';

export interface HttpSettings {
  timeoutMs: number; // give up on one request after this long
  maxAttempts: number; // 1 try + (maxAttempts - 1) retries
  retryBaseMs: number; // wait before retry n = retryBaseMs * n
  delayMs: number; // polite pause between requests to the same store
}

export const HTTP: HttpSettings = {
  timeoutMs: 20_000,
  maxAttempts: 3,
  retryBaseMs: 2_000,
  delayMs: 1_500,
};

export const IMAGES = { workers: 2, pauseMs: 300 };

/**
 * Safety net for API paging (Tropic, Amko): never read more than this many
 * pages of one category. 100 pages x 100 products is far more than any basket
 * category has (the biggest, Tropic coffee, has about 800), so this only
 * stops a run if a store API misbehaves and keeps saying "there is more".
 */
export const MAX_PAGES_PER_CATEGORY = 100;

export interface MatchThresholds {
  /** Fuzzy score at or above this: the two listings are linked automatically. */
  autoMatch: number;
  /** Fuzzy score at or above this (but below autoMatch): sent to manual review. */
  review: number;
}

export const MATCH_THRESHOLDS: MatchThresholds = { autoMatch: 0.9, review: 0.7 };

/** Throws if the thresholds make no sense (checked before every build). */
export function validateThresholds(t: MatchThresholds): MatchThresholds {
  const ok = (x: number) => Number.isFinite(x) && x >= 0 && x <= 1;
  if (!ok(t.autoMatch) || !ok(t.review)) throw new Error('Match thresholds must be numbers between 0 and 1');
  if (t.review >= t.autoMatch) throw new Error('Match threshold "review" must be lower than "autoMatch"');
  return t;
}
