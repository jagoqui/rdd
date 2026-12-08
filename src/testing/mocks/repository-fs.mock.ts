import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';

const encoder = new TextEncoder();

const missing = (path: string): Error => Object.assign(new Error(`ENOENT: ${path}`), { code: 'ENOENT' });

const toBytes = (content: string | Uint8Array): Uint8Array =>
  typeof content === 'string' ? encoder.encode(content) : content;

export const createRepositoryFsMock = (content: InMemoryFsContent = {}) => {
  const readFileIfExists = async (path: string): Promise<Uint8Array | undefined> => {
    const file = content.files?.[path];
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
    lstat: vi.fn(async (path: string) => content.stats?.[path]),
    readlink: vi.fn(async (path: string) => content.links?.[path] ?? ''),
    readdir: vi.fn(async (path: string) => {
      const entries = content.directories?.[path];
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
