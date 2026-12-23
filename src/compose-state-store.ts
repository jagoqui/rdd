import { join } from 'node:path';

import type { ReviewPortsOptions } from '#compose.model.ts';
import type { ReviewStateStore } from '#review-state/application/ports/review-state-store.port.ts';
import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';
import { createLocalReviewStateStore } from '#review-state/infrastructure/local-review-state-store/local-review-state-store.adapter.ts';

export const createLock = (options: ReviewPortsOptions, lockPath: string): StoreLock =>
  options.remote === undefined ? createFileStoreLock({ lockPath }) : options.remote.lock(lockPath);

export const createStateStore = (options: ReviewPortsOptions, reviewTransactionsDir: string): ReviewStateStore =>
  createLocalReviewStateStore({
    fs: options.fs,
    lock: createLock(options, join(reviewTransactionsDir, 'v2', 'LOCK')),
    reviewTransactionsDir,
    clock: options.clock,
  });
