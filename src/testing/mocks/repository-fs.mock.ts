import { resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';

const encoder = new TextEncoder();

const missing = (path: string): Error => Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });

const toBytes = (content: string | Uint8Array): Uint8Array =>
  typeof content === 'string' ? encoder.encode(content) : content;

// Keys are compared as resolved paths, so a test may write `/repo/.git` and still match what `node:path` builds on Windows.
const byResolvedPath = <T>(record: Readonly<Record<string, T>> | undefined): Map<string, T> =>
  new Map(Object.entries(record ?? {}).map(([path, value]) => [resolve(path), value]));

export const createRepositoryFsMock = (content: InMemoryFsContent = {}) => {
  const files = byResolvedPath(content.files);
  const stats = byResolvedPath(content.stats);
  const links = byResolvedPath(content.links);
  const directories = byResolvedPath(content.directories);
  const readFileIfExists = async (path: string): Promise<Uint8Array | undefined> => {
    const file = files.get(resolve(path));
    return file === undefined ? undefined : toBytes(file);
  };
  return {
    readFile: vi.fn(async (path: string) => {
      const file = await readFileIfExists(path);
      if (file === undefined) {
        throw missing(path);
      }
      return file;
    }),
    readFileIfExists: vi.fn(readFileIfExists),
    lstat: vi.fn(async (path: string) => stats.get(resolve(path))),
    readlink: vi.fn(async (path: string) => links.get(resolve(path)) ?? ''),
    readdir: vi.fn(async (path: string) => {
      const entries = directories.get(resolve(path));
      if (entries === undefined) {
        throw missing(path);
      }
      return entries;
    }),
    mkdir: vi.fn(async (_path: string): Promise<void> => undefined),
    writeFileAtomic: vi.fn(async (_path: string, _data: Uint8Array): Promise<void> => undefined),
    removeTree: vi.fn(async (_path: string): Promise<void> => undefined),
  } satisfies RepositoryFs;
};
