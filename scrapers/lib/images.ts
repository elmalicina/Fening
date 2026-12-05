// Optional product image download. Only runs with `npm run scrape -- --images`.
// Images go to <data>/images/<store>/ and are never downloaded twice.

import fs from 'node:fs/promises';
import path from 'node:path';
import { IMAGES, USER_AGENT, type HttpSettings } from '../config.ts';
import type { RawProduct } from '../stores/types.ts';
import { HttpError, sleep, withRetry } from './http.ts';

export async function downloadImages(dataDir: string, store: string, products: RawProduct[], http: HttpSettings): Promise<void> {
  const dir = path.join(dataDir, 'images', store);
  await fs.mkdir(dir, { recursive: true });
  const queue = products.filter((p) => p.imageUrl);
  let ok = 0;

  const worker = async () => {
    for (let p = queue.shift(); p; p = queue.shift()) {
      const imageUrl = p.imageUrl!;
      const ext = (imageUrl.split('?')[0].match(/\.(jpe?g|png|webp|gif)$/i)?.[1] ?? 'jpg').toLowerCase();
      const file = path.join(dir, `${p.id.replace(/[^\w-]/g, '_')}.${ext}`);
      // Stored with "/" so the JSON looks the same on Windows and macOS.
      p.image = path.relative(dataDir, file).replaceAll('\\', '/');
      try {
        await fs.access(file); // already downloaded
        ok++;
        continue;
      } catch {
        // not there yet: download below
      }
      try {
        await withRetry(`image ${store}/${p.id}`, async () => {
          const res = await fetch(encodeURI(decodeURI(imageUrl)), {
            headers: { 'User-Agent': USER_AGENT },
            signal: AbortSignal.timeout(http.timeoutMs),
          });
          if (!res.ok) throw new HttpError(res.status, `HTTP ${res.status}`);
          await fs.writeFile(file, Buffer.from(await res.arrayBuffer()));
        }, http);
        ok++;
        await sleep(IMAGES.pauseMs);
      } catch (e) {
        delete p.image;
        console.warn(`  ! ${(e as Error).message}`);
      }
    }
  };
  await Promise.all(Array.from({ length: IMAGES.workers }, worker));
  console.log(`  ${store}: ${ok} images`);
}
