import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import { createTunnelStoreLock } from '#review-state/infrastructure/tunnel-store-lock/tunnel-store-lock.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';

const LOCK = '/repo/.git/rdd/review-transactions/.lock';

describe('createTunnelStoreLock', () => {
  it('runs the operation under an exclusive lease and releases it afterwards', async () => {
    const channel = createFakeWriteBackChannel();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK });

    const result = await lock.withLock(async () => {
      await expect(channel.acquire(LOCK, 'exclusive', 1000)).resolves.toBeUndefined();
      return 'done';
    });

    expect(result).toBe('done');
    await expect(channel.acquire(LOCK, 'exclusive', 1000)).resolves.toBeDefined();
  });

  it('releases the lease and rethrows when the operation fails', async () => {
    const channel = createFakeWriteBackChannel();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK });

    await expect(
      lock.withLock(async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
    await expect(channel.acquire(LOCK, 'exclusive', 1000)).resolves.toBeDefined();
  });

  it('keeps the result of a committed operation when the release cannot reach the channel', async () => {
    const channel = createFakeWriteBackChannel({
      fail: (operation) => (operation === 'release' ? new Error('down') : undefined),
    });
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK });

    await expect(lock.withLock(async () => 'committed')).resolves.toBe('committed');
  });

  it('rethrows the failure of the operation, not the one of a release that cannot reach the channel', async () => {
    const channel = createFakeWriteBackChannel({
      fail: (operation) => (operation === 'release' ? new Error('down') : undefined),
    });
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK });

    await expect(
      lock.withLock(async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
  });

  it('asks for a lease of the configured ttl', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, ttlMs: 500 });

    await lock.withLock(async () => {
      clock = 499;
      await expect(channel.acquire(LOCK, 'exclusive', 1)).resolves.toBeUndefined();
      clock = 500;
      await expect(channel.acquire(LOCK, 'exclusive', 1)).resolves.toBeDefined();
    });
  });
});

describe('createTunnelStoreLock: contention', () => {
  it('serializes two holders: the second waits, polling, until the first releases', async () => {
    const channel = createFakeWriteBackChannel();
    const order: Array<string> = [];
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const sleep = vi.fn(async () => {
      release();
      await Promise.resolve();
    });
    const first = createTunnelStoreLock({ channel, lockPath: LOCK }).withLock(async () => {
      order.push('first:start');
      await gate;
      order.push('first:end');
    });
    await Promise.resolve();
    await Promise.resolve();
    const second = createTunnelStoreLock({ channel, lockPath: LOCK, sleep, pollMs: 5 }).withLock(async () => {
      order.push('second');
    });

    await Promise.all([first, second]);

    expect(order).toEqual(['first:start', 'first:end', 'second']);
    expect(sleep).toHaveBeenCalledWith(5);
  });

  it('times out with the same typed error as the file lock when the lease never frees up', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    await channel.acquire(LOCK, 'exclusive', 1_000_000);
    const lock = createTunnelStoreLock({
      channel,
      lockPath: LOCK,
      timeoutMs: 100,
      pollMs: 40,
      now: () => clock,
      sleep: async (ms) => {
        clock += ms;
      },
    });
    const operation = vi.fn(async () => 'never');

    await expect(lock.withLock(operation)).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
    expect(operation).not.toHaveBeenCalled();
  });

  it('acquires after a dead holder lease expires on its own', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    await channel.acquire(LOCK, 'exclusive', 100);
    const lock = createTunnelStoreLock({
      channel,
      lockPath: LOCK,
      timeoutMs: 1000,
      pollMs: 60,
      now: () => clock,
      sleep: async (ms) => {
        clock += ms;
      },
    });

    await expect(lock.withLock(async () => 'ok')).resolves.toBe('ok');
  });

  it('polls with the real timer when no sleep is injected', async () => {
    const channel = createFakeWriteBackChannel();
    const held = await channel.acquire(LOCK, 'exclusive', 15);
    expect(held).toBeDefined();
    const lock = createTunnelStoreLock({ channel, lockPath: LOCK, pollMs: 5, timeoutMs: 1000 });

    await expect(lock.withLock(async () => 'ok')).resolves.toBe('ok');
  });
});
