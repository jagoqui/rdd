import { ReviewStoreLockLost } from '#review-state/domain/review-store-lock-lost/review-store-lock-lost.error.ts';
import { createTunnelStoreLock } from '#review-state/infrastructure/tunnel-store-lock/tunnel-store-lock.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';

const LOCK = '/repo/.git/rdd/review-transactions/.lock';

const manual = (): {
  every: (tick: () => void, ms: number) => () => void;
  fire: () => void;
  stopped: () => boolean;
  ms: () => number;
} => {
  let tick: () => void = () => undefined;
  let stopped = false;
  let period = 0;
  return {
    every: (run, ms) => {
      tick = run;
      period = ms;
      return () => {
        stopped = true;
      };
    },
    fire: () => tick(),
    stopped: () => stopped,
    ms: () => period,
  };
};
const settle = async (): Promise<void> => {
  for (let index = 0; index < 5; index += 1) {
    await Promise.resolve();
  }
};

describe('createTunnelStoreLock: renewal', () => {
  it('renews the held lease every third of the ttl, so a long operation keeps the lock', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    const timer = manual();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, ttlMs: 300, every: timer.every, now: () => clock });

    const result = await lock.withLock(async () => {
      clock = 250;
      timer.fire();
      await settle();
      clock = 500;
      await expect(channel.acquire(LOCK, 'exclusive', 1)).resolves.toBeUndefined();
      return 'long';
    });

    expect(result).toBe('long');
    expect(timer.ms()).toBe(100);
    expect(timer.stopped()).toBe(true);
    expect(channel.stats().byOperation['renew']).toBe(1);
  });

  it('ends with ReviewStoreLockLost when the lease expired and a renewal is refused', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    const timer = manual();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, ttlMs: 100, every: timer.every });

    await expect(
      lock.withLock(async () => {
        clock = 150;
        timer.fire();
        await settle();
        return 'done';
      }),
    ).rejects.toBeInstanceOf(ReviewStoreLockLost);
    expect(timer.stopped()).toBe(true);
  });

  it('counts a renewal that fails on the wire as a lost lock, and still releases', async () => {
    const channel = createFakeWriteBackChannel({
      fail: (operation) => (operation === 'renew' ? new Error('tunnel down') : undefined),
    });
    const timer = manual();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, every: timer.every });

    await expect(
      lock.withLock(async () => {
        timer.fire();
        await settle();
      }),
    ).rejects.toBeInstanceOf(ReviewStoreLockLost);
    await expect(channel.acquire(LOCK, 'exclusive', 1)).resolves.toBeDefined();
  });

  it('keeps the operation error when it fails after the lease was lost', async () => {
    const channel = createFakeWriteBackChannel({
      fail: (operation) => (operation === 'renew' ? new Error('down') : undefined),
    });
    const timer = manual();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, every: timer.every });

    await expect(
      lock.withLock(async () => {
        timer.fire();
        await settle();
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
  });

  it('renews on a real interval when none is injected', async () => {
    const channel = createFakeWriteBackChannel();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, ttlMs: 30 });

    await lock.withLock(() => new Promise<void>((resolve) => setTimeout(resolve, 60)));

    expect(channel.stats().byOperation['renew']).toBeGreaterThanOrEqual(1);
  });
});
