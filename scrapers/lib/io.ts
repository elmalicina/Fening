import fs from 'node:fs/promises';
import path from 'node:path';

export async function readJson<T>(file: string, fallback?: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(file, 'utf8')) as T;
  } catch (e) {
    const notFound = (e as NodeJS.ErrnoException).code === 'ENOENT';
    if (notFound && fallback !== undefined) return fallback;
    throw new Error(`Cannot read ${file}: ${(e as Error).message}`, { cause: e });
  }
}

export async function writeJson(file: string, data: unknown): Promise<void> {
  await fs.mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  await fs.rename(tmp, file);
}
