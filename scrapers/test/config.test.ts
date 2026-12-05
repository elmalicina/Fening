import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, it } from 'node:test';
import { DATA_DIR, MATCH_THRESHOLDS, SCRAPER_DIR, resolveOutDir, validateThresholds } from '../config.ts';

describe('config', () => {
  it('stores data in scrapers/data, whatever the current folder', () => {
    assert.equal(path.basename(SCRAPER_DIR), 'scrapers');
    assert.equal(DATA_DIR, path.join(SCRAPER_DIR, 'data'));
    assert.equal(resolveOutDir(), DATA_DIR);
    assert.equal(resolveOutDir('live-check'), path.join(DATA_DIR, 'live-check'));
  });

  it('refuses output folders outside scrapers/data', () => {
    assert.throws(() => resolveOutDir('../src'), /inside scrapers\/data/);
    assert.throws(() => resolveOutDir('.'), /inside scrapers\/data/);
    assert.throws(() => resolveOutDir(path.resolve('/tmp/x')), /inside scrapers\/data/);
  });

  it('accepts the default match thresholds', () => {
    assert.doesNotThrow(() => validateThresholds(MATCH_THRESHOLDS));
  });

  it('rejects invalid match thresholds', () => {
    assert.throws(() => validateThresholds({ autoMatch: 0.7, review: 0.9 }), /lower/);
    assert.throws(() => validateThresholds({ autoMatch: 0.8, review: 0.8 }), /lower/);
    assert.throws(() => validateThresholds({ autoMatch: 1.2, review: 0.5 }), /between 0 and 1/);
    assert.throws(() => validateThresholds({ autoMatch: Number.NaN, review: 0.5 }), /between 0 and 1/);
  });
});
