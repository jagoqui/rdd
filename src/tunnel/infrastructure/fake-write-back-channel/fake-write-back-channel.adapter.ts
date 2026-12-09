import { createHash } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';

import type {
  FakeWriteBackChannel,
  FakeWriteBackChannelOptions,
} from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.model.ts';
import { createLeaseTable } from '#tunnel/infrastructure/fake-write-back-channel/lease-table/lease-table.ts';
import { createMemoryTree } from '#tunnel/infrastructure/fake-write-back-channel/memory-tree/memory-tree.ts';

const sha256 = (bytes: Uint8Array): string => createHash('sha256').update(bytes).digest('hex');

const normalize = (path: string): string => path.replaceAll('\\', '/').replace(/\/+$/u, '');

// An in-memory connector: the same operations as the real write-back channel, with injectable latency, failures
// and lease expiry. It keeps no state outside the instance.
export const createFakeWriteBackChannel = ({
  latencyMs = 0,
  sleep = (ms) => delay(ms),
  now = Date.now,
  fail,
}: FakeWriteBackChannelOptions = {}): FakeWriteBackChannel => {
  const tree = createMemoryTree();
  const leases = createLeaseTable(now);
  const counters: { calls: number; readonly byOperation: Record<string, number> } = { calls: 0, byOperation: {} };

  const roundTrip = async <T>(operation: string, rawPath: string, run: (path: string) => T): Promise<T> => {
    counters.calls += 1;
    counters.byOperation[operation] = (counters.byOperation[operation] ?? 0) + 1;
    if (latencyMs > 0) {
      await sleep(latencyMs);
    }
    const failure = fail?.(operation, rawPath);
    if (failure !== undefined) {
      throw failure;
    }
    return run(normalize(rawPath));
  };

  return {
    stats: () => ({ calls: counters.calls, byOperation: { ...counters.byOperation } }),
    read: (path) =>
      roundTrip('read', path, (target) => {
        const bytes = tree.get(target);
        return bytes === undefined ? undefined : { bytes: bytes.slice(), hash: sha256(bytes) };
      }),
    stat: (path) => roundTrip('stat', path, tree.stat),
    list: (path) => roundTrip('list', path, tree.list),
    mkdirp: (path) => roundTrip('mkdirp', path, tree.mkdirp),
    writeAtomic: (path, bytes) =>
      roundTrip('writeAtomic', path, (target) => {
        tree.put(target, bytes);
        return { hash: sha256(bytes) };
      }),
    writeExclusive: (path, bytes) =>
      roundTrip('writeExclusive', path, (target) => {
        if (tree.stat(target) !== undefined) {
          return false;
        }
        tree.put(target, bytes);
        return true;
      }),
    rename: (from, to) => roundTrip('rename', from, (source) => tree.rename(source, normalize(to))),
    remove: (path) => roundTrip('remove', path, tree.remove),
    acquire: (path, mode, ttlMs) => roundTrip('acquire', path, (target) => leases.acquire(target, mode, ttlMs)),
    renew: (lease, ttlMs) => roundTrip('renew', lease.path, () => leases.renew(lease, ttlMs)),
    release: (lease) => roundTrip('release', lease.path, () => leases.release(lease)),
  };
};
