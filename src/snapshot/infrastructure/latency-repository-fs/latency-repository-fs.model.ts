import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';

export interface LatencyStats {
  readonly calls: number;
  readonly bytesRead: number;
  readonly bytesWritten: number;
  readonly byOperation: Readonly<Record<string, number>>;
}

export interface LatencyRepositoryFs extends RepositoryFs {
  readonly stats: () => LatencyStats;
}

export interface LatencyOptions {
  readonly latencyMs: number;
}
