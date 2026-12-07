import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface TerminalAbandonmentRecorderOptions {
  readonly fs: RepositoryFs;
  readonly reviewTransactionsDir: string;
}
