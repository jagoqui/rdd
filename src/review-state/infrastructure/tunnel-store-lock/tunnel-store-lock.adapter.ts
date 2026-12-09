import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import { ReviewStoreLockLost } from '#review-state/domain/review-store-lock-lost/review-store-lock-lost.error.ts';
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

const defaultEvery = (tick: () => void, ms: number): (() => void) => {
  const timer = setInterval(tick, ms);
  timer.unref();
  return () => clearInterval(timer);
};

// `StoreLock` as an exclusive lease on the user's machine, renewed while the operation runs. When a renewal is
// refused or the tunnel fails, the lock is lost: the operation cannot be undone, so it ends with ReviewStoreLockLost.
export const createTunnelStoreLock = ({
  channel,
  lockPath,
  ttlMs = DEFAULT_LEASE_TTL_MS,
  timeoutMs = DEFAULT_LOCK_TIMEOUT_MS,
  pollMs = DEFAULT_LOCK_POLL_MS,
  renewEveryMs = Math.max(1, Math.floor(ttlMs / 3)),
  every = defaultEvery,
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
      let lost = false;
      const stopRenewing = every(() => {
        channel.renew(lease, ttlMs).then(
          (renewed) => {
            lost ||= !renewed;
          },
          () => {
            lost = true;
          },
        );
      }, renewEveryMs);
      try {
        const result = await operation();
        if (lost) {
          throw new ReviewStoreLockLost(lockPath);
        }
        return result;
      } finally {
        stopRenewing();
        // The lease expires on its own, so a release that cannot reach the channel must not turn a committed
        // operation into a failure, nor replace the error of one that failed.
        await channel.release(lease).catch(() => undefined);
      }
    },
  };
};
