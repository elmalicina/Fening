// Supabase connection for the scraper's own commands (npm run ingest, npm run match).
// Uses the SECRET key from scrapers/.env.local. The secret key skips all security
// rules: it never goes into Git, a VITE_ variable or the React app.

import path from 'node:path';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SCRAPER_DIR } from '../config.ts';

/** True for a secret key (sb_secret_...) or a legacy service_role key. */
export function isSecretKey(k: string): boolean {
  if (k.startsWith('sb_secret_')) return true;
  try {
    return JSON.parse(Buffer.from(k.split('.')[1], 'base64url').toString()).role === 'service_role';
  } catch {
    return false;
  }
}

/** Connect with the secret key, or throw a clear error (the key itself is never shown). */
export function secretClient(): SupabaseClient {
  try {
    process.loadEnvFile(path.join(SCRAPER_DIR, '.env.local'));
  } catch {
    throw new Error('scrapers/.env.local not found. Copy scrapers/.env.example to scrapers/.env.local and fill in the values.');
  }
  const url = (process.env.SUPABASE_URL ?? '').trim();
  const key = (process.env.SUPABASE_SECRET_KEY ?? '').trim();
  if (!url || !key) throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must both be set in scrapers/.env.local.');
  if (!isSecretKey(key)) throw new Error('SUPABASE_SECRET_KEY is not a secret key (it must start with sb_secret_). Never use it in the app.');
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Supabase returns at most 1000 rows per read, so read page by page. */
export async function readAll<T>(
  label: string,
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>,
): Promise<T[]> {
  const SIZE = 1000;
  const rows: T[] = [];
  for (let from = 0; ; from += SIZE) {
    const { data, error } = await page(from, from + SIZE - 1);
    if (error) throw new Error(`reading ${label}: ${error.message}`);
    rows.push(...(data ?? []));
    if (!data || data.length < SIZE) return rows;
  }
}
