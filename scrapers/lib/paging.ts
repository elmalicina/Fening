// Read a list that a store API hands out in pages ("page 1, page 2, ...").
//
// Why a separate helper: Tropic and Amko both split a category into pages, and
// the stopping rules are the same for both. Keeping them here means they are
// written (and tested) once.

import { sleep } from './http.ts';

/** What one page request returns. */
export interface Page<T> {
  items: T[];
  /** true when the store says this was the last page. */
  isLast: boolean;
}

export interface PagingOptions {
  /** Stop once this many items are collected (undefined = no limit, take everything). */
  limit?: number;
  /** Safety net: never ask for more pages than this, even if the store keeps saying "more". */
  maxPages: number;
  /** Polite pause between two page requests, in ms. */
  delayMs: number;
}

/**
 * Calls `fetchPage(0)`, `fetchPage(1)`, ... and joins the items.
 * Page numbers start at 0 here; each store converts them to its own numbering.
 *
 * Stops when: the store says it was the last page, a page is empty,
 * `limit` items are collected, or `maxPages` pages were read.
 */
export async function collectPages<T>(
  fetchPage: (pageIndex: number) => Promise<Page<T>>,
  options: PagingOptions,
): Promise<T[]> {
  const all: T[] = [];
  for (let pageIndex = 0; pageIndex < options.maxPages; pageIndex++) {
    if (pageIndex > 0) await sleep(options.delayMs);
    const { items, isLast } = await fetchPage(pageIndex);
    all.push(...items);
    if (options.limit !== undefined && all.length >= options.limit) return all.slice(0, options.limit);
    if (isLast || items.length === 0) break;
  }
  return all;
}
