import { setTimeout as sleep } from 'node:timers/promises';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type {
  LatencyOptions,
  LatencyRepositoryFs,
} from '#snapshot/infrastructure/latency-repository-fs/latency-repository-fs.model.ts';

interface Counters {
  calls: number;
  bytesRead: number;
  bytesWritten: number;
  readonly byOperation: Record<string, number>;
}

export const createLatencyRepositoryFs = (inner: RepositoryFs, options: LatencyOptions): LatencyRepositoryFs => {
  const counters: Counters = { calls: 0, bytesRead: 0, bytesWritten: 0, byOperation: {} };
  const roundTrip = async <T>(operation: string, run: () => Promise<T>): Promise<T> => {
    counters.calls += 1;
    counters.byOperation[operation] = (counters.byOperation[operation] ?? 0) + 1;
    if (options.latencyMs > 0) {
      await sleep(options.latencyMs);
    }
    return run();
  };
  const countRead = <T extends Uint8Array | undefined>(data: T): T => {
    counters.bytesRead += data?.byteLength ?? 0;
    return data;
  };
  return {
    stats: () => ({ ...counters, byOperation: { ...counters.byOperation } }),
    readFile: (path) => roundTrip('readFile', async () => countRead(await inner.readFile(path))),
    readFileIfExists: (path) => roundTrip('readFile', async () => countRead(await inner.readFileIfExists(path))),
    lstat: (path) => roundTrip('lstat', () => inner.lstat(path)),
    readlink: (path) => roundTrip('readlink', () => inner.readlink(path)),
    readdir: (path) => roundTrip('readdir', () => inner.readdir(path)),
    mkdir: (path) => roundTrip('mkdir', () => inner.mkdir(path)),
    writeFileAtomic: (path, data) =>
      roundTrip('writeFileAtomic', async () => {
        counters.bytesWritten += data.byteLength;
        await inner.writeFileAtomic(path, data);
      }),
    removeTree: (path) => roundTrip('removeTree', () => inner.removeTree(path)),
  };
};
