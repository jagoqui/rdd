import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface LocalReviewStateStoreOptions {
  readonly fs: RepositoryFs;
  readonly lock: StoreLock;
  readonly reviewTransactionsDir: string;
  readonly clock: Clock;
}
