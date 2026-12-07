// Polite and reliable requests: timeout, a few retries, pauses.

import type { HttpSettings } from '../config.ts';

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** An HTTP response with a non-2xx status. */
export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

/**
 * Should we try again after this error?
 * - 429 (too many requests) and 5xx (server problem): yes, it may be temporary.
 * - Other HTTP errors (401/403 forbidden, 404 not found ...): no. The site said no;
 *   we respect that and never try to get around it.
 * - Network errors and timeouts (not HttpError): yes.
 */
export function isRetryable(error: unknown): boolean {
  if (error instanceof HttpError) return error.status === 429 || error.status >= 500;
  return true;
}

type RetrySettings = Pick<HttpSettings, 'maxAttempts' | 'retryBaseMs'>;

/** Run `fn`; on a retryable error wait a bit longer each time and try again. */
export async function withRetry<T>(label: string, fn: () => Promise<T>, settings: RetrySettings): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      const message = (error as Error).message;
      if (attempt >= settings.maxAttempts || !isRetryable(error)) {
        throw new Error(`${label}: ${message}${attempt > 1 ? ` (after ${attempt} attempts)` : ''}`, { cause: error });
      }
      const wait = settings.retryBaseMs * attempt;
      console.warn(`    ! ${label}: ${message} – retry ${attempt}/${settings.maxAttempts - 1} in ${wait / 1000}s`);
      await sleep(wait);
    }
  }
}

/** GET a JSON document with timeout + retries. */
export async function fetchJson<T>(url: string, label: string, settings: HttpSettings, headers: Record<string, string> = {}): Promise<T> {
  return withRetry(label, async () => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(settings.timeoutMs) });
    if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status}`);
    return (await res.json()) as T;
  }, settings);
}
