import { randomUUID } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import { hostname } from 'node:os';
import { dirname } from 'node:path';

import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  DEFAULT_LOCK_GRACE_MS,
  DEFAULT_LOCK_POLL_MS,
  DEFAULT_LOCK_TIMEOUT_MS,
} from '#review-state/infrastructure/file-store-lock/file-store-lock.constants.ts';
import type { FileStoreLockOptions } from '#review-state/infrastructure/file-store-lock/file-store-lock.model.ts';
import { breakStaleLock } from '#review-state/infrastructure/lock-break/break-stale-lock/break-stale-lock.ts';
import { createExclusiveFile } from '#review-state/infrastructure/lock-break/create-exclusive-file/create-exclusive-file.ts';
import { parseLockOwner } from '#review-state/infrastructure/lock-owner/parse-lock-owner/parse-lock-owner.ts';
import { RETRYING_REMOVE } from '#shared/infrastructure/windows-fs/windows-fs.ts';

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

export const createFileStoreLock = ({
  lockPath,
  ownerId,
  timeoutMs = DEFAULT_LOCK_TIMEOUT_MS,
  pollMs = DEFAULT_LOCK_POLL_MS,
  graceMs = DEFAULT_LOCK_GRACE_MS,
  sleep = defaultSleep,
  now = Date.now,
}: FileStoreLockOptions): StoreLock => {
  const clock = { now, graceMs };

  const acquire = async (token: string): Promise<void> => {
    const deadline = now() + timeoutMs;
    const content = JSON.stringify({ pid: process.pid, host: hostname(), token });
    const attempt = async (): Promise<void> => {
      if (await createExclusiveFile(lockPath, content)) {
        return;
      }
      if (await breakStaleLock({ lockPath, claimText: content, clock })) {
        return attempt();
      }
      if (now() >= deadline) {
        throw new ReviewStoreLockTimeout(lockPath, timeoutMs);
      }
      await sleep(pollMs);
      return attempt();
    };
    await attempt();
  };

  const release = async (token: string): Promise<void> => {
    const current = await fsp.readFile(lockPath, 'utf8').catch(() => undefined);
    if (current !== undefined && parseLockOwner(current)?.token === token) {
      await fsp.rm(lockPath, RETRYING_REMOVE);
    }
  };

  return {
    withLock: async (operation) => {
      const token = ownerId ?? randomUUID();
      await fsp.mkdir(dirname(lockPath), { recursive: true });
      await acquire(token);
      try {
        return await operation();
      } finally {
        await release(token);
      }
    },
  };
};
