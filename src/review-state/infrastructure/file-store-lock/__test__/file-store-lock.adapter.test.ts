import { existsSync, promises as fsp, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  gate,
  lockPathIn,
  overlapProbe,
  quick,
  sandbox,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';

afterAll(() => sandbox.cleanup());

describe('createFileStoreLock run and release', () => {
  it('runs the operation, returns its value and removes the lock file', async () => {
    const lockPath = lockPathIn();
    const lock = createFileStoreLock({ lockPath });

    await expect(
      lock.withLock(async () => {
        const owner = JSON.parse(readFileSync(lockPath, 'utf8'));
        return owner;
      }),
    ).resolves.toEqual({ pid: process.pid, host: hostname(), token: expect.any(String) });

    expect(existsSync(lockPath)).toBe(false);
  });

  it('records the configured owner id as the token', async () => {
    const lockPath = lockPathIn();
    const lock = createFileStoreLock({ lockPath, ownerId: 'owner-7' });

    await expect(lock.withLock(async () => JSON.parse(readFileSync(lockPath, 'utf8')).token)).resolves.toBe('owner-7');
  });

  it('releases the lock when the operation fails', async () => {
    const lockPath = lockPathIn();
    const lock = createFileStoreLock({ lockPath });

    await expect(lock.withLock(() => Promise.reject(new Error('boom')))).rejects.toThrow('boom');

    expect(existsSync(lockPath)).toBe(false);
  });

  it('leaves a lock it no longer owns when it releases', async () => {
    const lockPath = lockPathIn();
    const lock = createFileStoreLock({ lockPath });

    await lock.withLock(async () => {
      writeFileSync(lockPath, JSON.stringify({ pid: process.pid, host: hostname(), token: 'someone-else' }));
    });

    expect(JSON.parse(readFileSync(lockPath, 'utf8')).token).toBe('someone-else');
  });

  it('tolerates the lock file having vanished before release', async () => {
    const lockPath = lockPathIn();
    const lock = createFileStoreLock({ lockPath });

    await expect(
      lock.withLock(async () => {
        rmSync(lockPath);
        return 'done';
      }),
    ).resolves.toBe('done');
  });

  it('rethrows an unexpected failure while creating the lock', async () => {
    const parent = sandbox.makeTempDir('rdd-lock-');
    writeFileSync(join(parent, 'file'), 'x');

    await expect(
      createFileStoreLock({ lockPath: join(parent, 'file', 'LOCK') }).withLock(async () => 1),
    ).rejects.toThrow();
  });

  it('rethrows an unexpected failure while creating the lock file', async () => {
    vi.spyOn(fsp, 'mkdir').mockResolvedValue(undefined);

    await expect(
      createFileStoreLock({ lockPath: join(lockPathIn(), 'missing', 'LOCK') }).withLock(async () => 1),
    ).rejects.toMatchObject({
      code: 'ENOENT',
    });
  });
});

describe('createFileStoreLock contention', () => {
  it('serialises concurrent operations', async () => {
    const lock = createFileStoreLock({ lockPath: lockPathIn(), timeoutMs: 5000, pollMs: 1 });
    const probe = overlapProbe();

    await Promise.all(Array.from({ length: 20 }, () => lock.withLock(probe.critical)));

    expect(probe.overlaps()).toBe(0);
  });

  it('waits for the holder, polling with the injected sleep', async () => {
    const lockPath = lockPathIn();
    const release = gate();
    const sleep = vi.fn(async (_ms: number) => {
      release.open();
      await new Promise((resolve) => setTimeout(resolve, 2));
    });
    const started = gate();
    const holder = createFileStoreLock({ lockPath }).withLock(() => {
      started.open();
      return release.promise;
    });
    await started.promise;
    const waiter = createFileStoreLock({ lockPath, sleep, pollMs: 7 }).withLock(async () => 'second');

    await expect(waiter).resolves.toBe('second');
    await holder;
    expect(sleep).toHaveBeenCalledWith(7);
  });

  it('rejects with a typed timeout and leaves the holder lock intact', async () => {
    const lockPath = lockPathIn();
    const release = gate();
    const started = gate();
    const holder = createFileStoreLock({ lockPath }).withLock(() => {
      started.open();
      return release.promise;
    });
    await started.promise;

    const contender = createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'never');

    await expect(contender).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
    await expect(contender).rejects.toMatchObject({ code: 'review_store_lock_timeout' });
    expect(existsSync(lockPath)).toBe(true);
    release.open();
    await holder;
    expect(existsSync(lockPath)).toBe(false);
  });
});
