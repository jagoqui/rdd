// Simulated remote FS for the F0 spike: every call pays one round trip.
// It measures how many round trips a freeze needs, not network throughput.
import { setTimeout as sleep } from 'node:timers/promises';

import type { RepositoryFs } from '../../ports/repository-fs.ts';

export interface LatencyStats {
  calls: number;
  bytesRead: number;
  bytesWritten: number;
  byOperation: Record<string, number>;
}

export interface LatencyFs extends RepositoryFs {
  stats(): LatencyStats;
}

export function createLatencyFs(inner: RepositoryFs, options: { latencyMs: number }): LatencyFs {
  const counters: LatencyStats = { calls: 0, bytesRead: 0, bytesWritten: 0, byOperation: {} };

  async function roundTrip<T>(operation: string, run: () => Promise<T>): Promise<T> {
    counters.calls += 1;
    counters.byOperation[operation] = (counters.byOperation[operation] ?? 0) + 1;
    if (options.latencyMs > 0) {
      await sleep(options.latencyMs);
    }
    return run();
  }

  return {
    stats: () => ({ ...counters, byOperation: { ...counters.byOperation } }),
    readFile: (path) =>
      roundTrip('readFile', async () => {
        const data = await inner.readFile(path);
        counters.bytesRead += data.byteLength;
        return data;
      }),
    readFileIfExists: (path) =>
      roundTrip('readFile', async () => {
        const data = await inner.readFileIfExists(path);
        counters.bytesRead += data?.byteLength ?? 0;
        return data;
      }),
    lstat: (path) => roundTrip('lstat', () => inner.lstat(path)),
    readlink: (path) => roundTrip('readlink', () => inner.readlink(path)),
    readdir: (path) => roundTrip('readdir', () => inner.readdir(path)),
    mkdir: (path) => roundTrip('mkdir', () => inner.mkdir(path)),
    writeFileAtomic: (path, data) =>
      roundTrip('writeFileAtomic', async () => {
        counters.bytesWritten += data.byteLength;
        await inner.writeFileAtomic(path, data);
      }),
  };
}
