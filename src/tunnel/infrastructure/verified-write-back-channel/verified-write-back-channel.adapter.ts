import { createHash } from 'node:crypto';

import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';
import { confinePath } from '#tunnel/domain/confine-path/confine-path.ts';
import { TunnelIntegrity } from '#tunnel/domain/tunnel-integrity/tunnel-integrity.error.ts';
import { TunnelPathEscape } from '#tunnel/domain/tunnel-path-escape/tunnel-path-escape.error.ts';

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

// The client side of the write-back channel (PRD §11): every path is confined to the state subtree before it leaves,
// every hash the connector returns is checked against the bytes, and a write never lands on a symlink.
export const createVerifiedWriteBackChannel = (channel: WriteBackChannel, root: string): WriteBackChannel => {
  const inside = (path: string): string => confinePath(root, path);
  const refuseSymlink = async (path: string): Promise<void> => {
    if ((await channel.stat(path))?.kind === 'symlink') {
      throw new TunnelPathEscape(path);
    }
  };
  return {
    read: async (path) => {
      const target = inside(path);
      const read = await channel.read(target);
      if (read !== undefined && read.hash !== sha256(read.bytes)) {
        throw new TunnelIntegrity('read', target);
      }
      return read;
    },
    stat: async (path) => channel.stat(inside(path)),
    list: async (path) => channel.list(inside(path)),
    mkdirp: async (path) => channel.mkdirp(inside(path)),
    writeAtomic: async (path, bytes) => {
      const target = inside(path);
      await refuseSymlink(target);
      const written = await channel.writeAtomic(target, bytes);
      if (written.hash !== sha256(bytes)) {
        throw new TunnelIntegrity('writeAtomic', target);
      }
      return written;
    },
    writeExclusive: async (path, bytes) => channel.writeExclusive(inside(path), bytes),
    rename: async (from, to) => {
      const source = inside(from);
      const target = inside(to);
      await refuseSymlink(target);
      return channel.rename(source, target);
    },
    remove: async (path) => channel.remove(inside(path)),
    acquire: async (path, mode, ttlMs) => channel.acquire(inside(path), mode, ttlMs),
    renew: (lease, ttlMs) => channel.renew(lease, ttlMs),
    release: (lease) => channel.release(lease),
  };
};
