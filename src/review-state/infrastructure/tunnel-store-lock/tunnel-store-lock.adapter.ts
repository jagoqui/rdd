import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  DEFAULT_LOCK_POLL_MS,
  DEFAULT_LOCK_TIMEOUT_MS,
} from '#review-state/infrastructure/file-store-lock/file-store-lock.constants.ts';
import { DEFAULT_LEASE_TTL_MS } from '#review-state/infrastructure/tunnel-store-lock/tunnel-store-lock.constants.ts';
import type { TunnelStoreLockOptions } from '#review-state/infrastructure/tunnel-store-lock/tunnel-store-lock.model.ts';
import type { Lease } from '#shared/application/ports/write-back-channel.port.ts';

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// `StoreLock` as an exclusive lease on the user's machine. It does not renew the lease, so an operation that outlives
// `ttlMs` loses the lock: renewal belongs to the write-back client (F2 T7).
export const createTunnelStoreLock = ({
  channel,
  lockPath,
  ttlMs = DEFAULT_LEASE_TTL_MS,
  timeoutMs = DEFAULT_LOCK_TIMEOUT_MS,
  pollMs = DEFAULT_LOCK_POLL_MS,
  sleep = defaultSleep,
  now = Date.now,
}: TunnelStoreLockOptions): StoreLock => {
  const acquire = async (): Promise<Lease> => {
    const deadline = now() + timeoutMs;
    const attempt = async (): Promise<Lease> => {
      const lease = await channel.acquire(lockPath, 'exclusive', ttlMs);
      if (lease !== undefined) {
        return lease;
      }
      if (now() >= deadline) {
        throw new ReviewStoreLockTimeout(lockPath, timeoutMs);
      }
      await sleep(pollMs);
      return attempt();
    };
    return attempt();
  };

  return {
    withLock: async (operation) => {
      const lease = await acquire();
      try {
        return await operation();
      } finally {
        await channel.release(lease);
      }
    },
  };
};
