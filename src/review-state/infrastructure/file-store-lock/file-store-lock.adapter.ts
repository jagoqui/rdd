import { createHash, randomUUID } from 'node:crypto';
import { promises as fsp } from 'node:fs';
import { hostname } from 'node:os';
import { dirname } from 'node:path';
import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  DEFAULT_LOCK_POLL_MS,
  DEFAULT_LOCK_TIMEOUT_MS,
} from '#review-state/infrastructure/file-store-lock/file-store-lock.constants.ts';
import type {
  FileStoreLockOptions,
  LockOwner,
} from '#review-state/infrastructure/file-store-lock/file-store-lock.model.ts';
import { hasErrorCode } from '#shared/infrastructure/has-error-code/has-error-code.ts';

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const parseOwner = (text: string): LockOwner | undefined => {
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== 'object' || value === null || !('pid' in value && 'host' in value && 'token' in value)) {
      return undefined;
    }
    const { pid, host, token } = value;
    return typeof pid === 'number' && typeof host === 'string' && typeof token === 'string'
      ? { pid, host, token }
      : undefined;
  } catch {
    return undefined;
  }
};

const isAlive = (pid: number): boolean => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return !hasErrorCode(error, ['ESRCH']);
  }
};

const createExclusive = async (path: string, content: string): Promise<boolean> => {
  try {
    await fsp.writeFile(path, content, { flag: 'wx' });
    return true;
  } catch (error) {
    if (hasErrorCode(error, ['EEXIST'])) {
      return false;
    }
    throw error;
  }
};

const readStaleOwner = async (lockPath: string): Promise<string | undefined> => {
  const text = await fsp.readFile(lockPath, 'utf8').catch(() => undefined);
  const owner = text === undefined ? undefined : parseOwner(text);
  return text !== undefined && owner?.host === hostname() && !isAlive(owner.pid) ? text : undefined;
};

const breakMarkerFor = (lockPath: string, staleText: string): string =>
  `${lockPath}.break-${createHash('sha256').update(staleText).digest('hex').slice(0, 16)}`;

export const createFileStoreLock = ({
  lockPath,
  ownerId,
  timeoutMs = DEFAULT_LOCK_TIMEOUT_MS,
  pollMs = DEFAULT_LOCK_POLL_MS,
  sleep = defaultSleep,
}: FileStoreLockOptions): StoreLock => {
  const acquire = async (token: string, claims: Array<string>): Promise<void> => {
    const deadline = Date.now() + timeoutMs;
    const content = JSON.stringify({ pid: process.pid, host: hostname(), token });
    const attempt = async (): Promise<void> => {
      if (await createExclusive(lockPath, content)) {
        return;
      }
      const stale = await readStaleOwner(lockPath);
      const marker = stale === undefined ? undefined : breakMarkerFor(lockPath, stale);
      if (marker !== undefined && (await createExclusive(marker, ''))) {
        claims.push(marker);
        await fsp.rm(lockPath, { force: true });
        return attempt();
      }
      if (Date.now() >= deadline) {
        throw new ReviewStoreLockTimeout(lockPath, timeoutMs);
      }
      await sleep(pollMs);
      return attempt();
    };
    await attempt();
  };

  const release = async (token: string): Promise<void> => {
    const current = await fsp.readFile(lockPath, 'utf8').catch(() => undefined);
    if (current !== undefined && parseOwner(current)?.token === token) {
      await fsp.rm(lockPath, { force: true });
    }
  };

  return {
    withLock: async (operation) => {
      const token = ownerId ?? randomUUID();
      const claims: Array<string> = [];
      await fsp.mkdir(dirname(lockPath), { recursive: true });
      try {
        await acquire(token, claims);
        try {
          return await operation();
        } finally {
          await release(token);
        }
      } finally {
        await Promise.all(claims.map((claim) => fsp.rm(claim, { force: true })));
      }
    },
  };
};
