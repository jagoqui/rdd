import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface TerminalConsumptionStoreOptions {
  readonly fs: RepositoryFs;
  readonly reviewTransactionsDir: string;
  readonly repositoryRoot: string;
}

export interface TerminalFact {
  readonly repository: string;
  readonly target: string;
  readonly lineage: string;
}
