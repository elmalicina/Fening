import { sleep } from './http.ts';

export interface Page<T> {
  items: T[];
  isLast: boolean;
}

export interface PagingOptions {
  limit?: number;
  maxPages: number;
  delayMs: number;
}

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
