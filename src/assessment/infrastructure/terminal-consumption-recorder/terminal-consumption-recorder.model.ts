import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface TerminalConsumption {
  readonly identity: string;
  readonly lineage: string;
  readonly worktree: string;
}

export interface TerminalConsumptionRecorder {
  readonly record: (consumption: TerminalConsumption) => Promise<void>;
}

export interface TerminalConsumptionRecorderOptions {
  readonly fs: RepositoryFs;
  readonly reviewTransactionsDir: string;
}
