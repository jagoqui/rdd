// Git object hashing, tree encoding and the two object sources:
// - repository objects (loose + packs) read through isomorphic-git, read-only;
// - the private store `<common-dir>/<ns>/objects` (PRD Q06), loose objects
//   written atomically, usable by git as an alternate object directory.
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

import { readObject, resolveRef } from 'isomorphic-git';

import type { FileStat, RepositoryFs } from '../ports/repository-fs.ts';

export const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
export const MODE_TREE = 0o40000;
export const MODE_FILE = 0o100644;
export const MODE_EXECUTABLE = 0o100755;
export const MODE_SYMLINK = 0o120000;
export const MODE_GITLINK = 0o160000;

export type ObjectType = 'blob' | 'tree' | 'commit' | 'tag';

export interface TreeEntry {
  name: string;
  mode: number;
  oid: string;
}

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function frame(type: ObjectType, content: Uint8Array): Uint8Array {
  const header = encoder.encode(`${type} ${content.byteLength}\0`);
  const framed = new Uint8Array(header.byteLength + content.byteLength);
  framed.set(header, 0);
  framed.set(content, header.byteLength);
  return framed;
}

export function hashObject(type: ObjectType, content: Uint8Array): string {
  return createHash('sha1').update(frame(type, content)).digest('hex');
}

/** Git tree order: byte order, with tree names compared as `name/`. */
function treeSortKey(entry: TreeEntry): Buffer {
  return Buffer.from(entry.mode === MODE_TREE ? `${entry.name}/` : entry.name, 'utf8');
}

export function encodeTree(entries: TreeEntry[]): Uint8Array {
  const sorted = [...entries].sort((left, right) => Buffer.compare(treeSortKey(left), treeSortKey(right)));
  const parts: Uint8Array[] = [];
  for (const entry of sorted) {
    parts.push(encoder.encode(`${entry.mode.toString(8)} ${entry.name}\0`));
    parts.push(Buffer.from(entry.oid, 'hex'));
  }
  return Buffer.concat(parts);
}

export function decodeTree(content: Uint8Array): TreeEntry[] {
  const entries: TreeEntry[] = [];
  let offset = 0;
  while (offset < content.byteLength) {
    const space = content.indexOf(0x20, offset);
    const nul = content.indexOf(0, space);
    if (space < 0 || nul < 0 || nul + 21 > content.byteLength) {
      throw new Error('corrupt tree object');
    }
    entries.push({
      mode: Number.parseInt(decoder.decode(content.subarray(offset, space)), 8),
      name: decoder.decode(content.subarray(space + 1, nul)),
      oid: Buffer.from(content.subarray(nul + 1, nul + 21)).toString('hex'),
    });
    offset = nul + 21;
  }
  return entries;
}

function enoent(path: string): Error {
  return Object.assign(new Error(`ENOENT: no such file or directory, '${path}'`), { code: 'ENOENT' });
}

function erofs(path: string): Error {
  return Object.assign(new Error(`EROFS: repository objects are read-only, '${path}'`), { code: 'EROFS' });
}

function isoStat(stat: FileStat) {
  return {
    isFile: () => stat.kind === 'file',
    isDirectory: () => stat.kind === 'directory',
    isSymbolicLink: () => stat.kind === 'symlink',
    mode: stat.mode,
    size: stat.size,
    ino: stat.ino,
    uid: stat.uid,
    gid: stat.gid,
    dev: stat.dev,
    mtimeMs: stat.mtimeSec * 1000 + stat.mtimeNsec / 1e6,
    ctimeMs: stat.ctimeSec * 1000 + stat.ctimeNsec / 1e6,
    mtimeSeconds: stat.mtimeSec,
    mtimeNanoseconds: stat.mtimeNsec,
    ctimeSeconds: stat.ctimeSec,
    ctimeNanoseconds: stat.ctimeNsec,
  };
}

/** Read-only isomorphic-git `fs` view over the port. Writes are refused. */
export function toIsomorphicFs(fs: RepositoryFs) {
  const stat = async (path: string) => {
    const result = await fs.lstat(path);
    if (result === undefined) {
      throw enoent(path);
    }
    return isoStat(result);
  };
  const refuse = async (path: string) => {
    throw erofs(path);
  };
  return {
    promises: {
      async readFile(path: string, options?: string | { encoding?: string }) {
        const data = await fs.readFileIfExists(path);
        if (data === undefined) {
          throw enoent(path);
        }
        const encoding = typeof options === 'string' ? options : options?.encoding;
        const buffer = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
        return encoding ? buffer.toString(encoding as BufferEncoding) : buffer;
      },
      async readdir(path: string) {
        try {
          return await fs.readdir(path);
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'ENOENT' || (error as NodeJS.ErrnoException).code === 'ENOTDIR') {
            throw enoent(path);
          }
          throw error;
        }
      },
      stat,
      lstat: stat,
      readlink: (path: string) => fs.readlink(path),
      writeFile: refuse,
      mkdir: refuse,
      rmdir: refuse,
      unlink: refuse,
      symlink: refuse,
      chmod: refuse,
    },
  };
}

export interface StoredObject {
  type: ObjectType;
  content: Uint8Array;
}

/**
 * Reads objects from the private store first, then from the repository.
 * `repoFs` is the read side (local disk or mirror); `stateFs` reaches `<ns>/`.
 */
export class ObjectDatabase {
  readonly #iso: ReturnType<typeof toIsomorphicFs>;
  readonly #commonDir: string;
  readonly #stateFs: RepositoryFs;
  readonly #storeDir: string;
  readonly #cache: object = {};

  constructor(repoFs: RepositoryFs, stateFs: RepositoryFs, commonDir: string, namespace: string) {
    this.#iso = toIsomorphicFs(repoFs);
    this.#commonDir = commonDir;
    this.#stateFs = stateFs;
    this.#storeDir = join(commonDir, namespace, 'objects');
  }

  get storeDir(): string {
    return this.#storeDir;
  }

  #loosePath(oid: string): string {
    return join(this.#storeDir, oid.slice(0, 2), oid.slice(2));
  }

  async read(oid: string): Promise<StoredObject> {
    if (oid === EMPTY_TREE) {
      return { type: 'tree', content: new Uint8Array(0) };
    }
    const loose = await this.#stateFs.readFileIfExists(this.#loosePath(oid));
    if (loose !== undefined) {
      const framed = inflateSync(loose);
      const nul = framed.indexOf(0);
      const type = decoder.decode(framed.subarray(0, nul)).split(' ')[0] as ObjectType;
      return { type, content: framed.subarray(nul + 1) };
    }
    const result = await readObject({ fs: this.#iso, gitdir: this.#commonDir, oid, format: 'content', cache: this.#cache });
    return { type: result.type as ObjectType, content: result.object as Uint8Array };
  }

  async readTree(oid: string): Promise<TreeEntry[]> {
    const object = await this.read(oid);
    if (object.type !== 'tree') {
      throw new Error(`object ${oid} is a ${object.type}, not a tree`);
    }
    return decodeTree(object.content);
  }

  async resolveRef(gitdir: string, ref: string): Promise<string | undefined> {
    try {
      return await resolveRef({ fs: this.#iso, gitdir, ref });
    } catch (error) {
      if ((error as { code?: string }).code === 'NotFoundError') {
        return undefined;
      }
      throw error;
    }
  }

  /** Idempotent: an object already in the private store is not rewritten. */
  async write(type: ObjectType, content: Uint8Array, oid = hashObject(type, content)): Promise<boolean> {
    const path = this.#loosePath(oid);
    if ((await this.#stateFs.lstat(path)) !== undefined) {
      return false;
    }
    await this.#stateFs.writeFileAtomic(path, deflateSync(frame(type, content)));
    return true;
  }
}
