import { existsSync, promises as fsp, mkdirSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  deadPid,
  gate,
  lockPathIn,
  plantLock,
  sandbox,
  setModifiedAt,
  steppingClock,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';

afterAll(() => sandbox.cleanup());

const GRACE_MS = 1000;
const WRITTEN_AT = 1_000_000_000;
const options = (clock: ReturnType<typeof steppingClock>) => ({
  ...clock,
  timeoutMs: 60,
  pollMs: 5,
  graceMs: GRACE_MS,
});
const plantAged = (lockPath: string, content: string): void => {
  mkdirSync(join(lockPath, '..'), { recursive: true });
  plantLock(lockPath, content);
  setModifiedAt(lockPath, WRITTEN_AT);
};

describe('createFileStoreLock recovery of a lock that was never fully written', () => {
  it.each([
    ['an empty owner file', ''],
    ['an unparseable owner file', 'half-writ'],
    ['an owner file without a pid', '{"host":"h","token":"t"}'],
  ])('breaks %s once it is older than the grace period', async (_label, content) => {
    const lockPath = lockPathIn();
    plantAged(lockPath, content);

    await expect(
      createFileStoreLock({ lockPath, ...options(steppingClock(WRITTEN_AT + GRACE_MS + 1)) }).withLock(
        async () => 'recovered',
      ),
    ).resolves.toBe('recovered');

    expect(existsSync(lockPath)).toBe(false);
  });

  it.each([
    ['an empty owner file', ''],
    ['an unparseable owner file', 'half-writ'],
  ])('never breaks %s that is still within the grace period', async (_label, content) => {
    const lockPath = lockPathIn();
    plantAged(lockPath, content);

    await expect(
      createFileStoreLock({ lockPath, ...options(steppingClock(WRITTEN_AT + 100)) }).withLock(async () => 'x'),
    ).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
    expect(existsSync(lockPath)).toBe(true);
  });

  it('keeps a lock exactly at the grace boundary', async () => {
    const lockPath = lockPathIn();
    plantAged(lockPath, '');

    await expect(
      createFileStoreLock({ lockPath, ...options(steppingClock(WRITTEN_AT + GRACE_MS - 60)) }).withLock(
        async () => 'x',
      ),
    ).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
  });

  it('never breaks an aged lock of a live owner on this host', async () => {
    const lockPath = lockPathIn();
    plantAged(lockPath, JSON.stringify({ pid: process.pid, host: hostname(), token: 'live' }));

    await expect(
      createFileStoreLock({ lockPath, ...options(steppingClock(WRITTEN_AT + 10 * GRACE_MS)) }).withLock(
        async () => 'x',
      ),
    ).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
    expect(existsSync(lockPath)).toBe(true);
  });

  it('never breaks an aged lock owned by another host', async () => {
    const lockPath = lockPathIn();
    plantAged(lockPath, JSON.stringify({ pid: deadPid(), host: 'elsewhere.invalid', token: 'remote' }));

    await expect(
      createFileStoreLock({ lockPath, ...options(steppingClock(WRITTEN_AT + 10 * GRACE_MS)) }).withLock(
        async () => 'x',
      ),
    ).rejects.toBeInstanceOf(ReviewStoreLockTimeout);
    expect(existsSync(lockPath)).toBe(true);
  });
});

describe('createFileStoreLock recovery of an abandoned break marker', () => {
  it('recovers a stale lock although a breaker died after creating its legacy marker', async () => {
    const lockPath = lockPathIn();
    mkdirSync(join(lockPath, '..'), { recursive: true });
    const text = plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    const { createHash } = await import('node:crypto');
    const digest = createHash('sha256').update(text).digest('hex').slice(0, 16);
    writeFileSync(`${lockPath}.break-${digest}`, '');

    await expect(
      createFileStoreLock({ lockPath, timeoutMs: 5000, pollMs: 1 }).withLock(async () => 'recovered'),
    ).resolves.toBe('recovered');
  });
});

describe('createFileStoreLock never removes a live lock', () => {
  it('lets a contender that read a stale owner earlier leave the lock a later holder took', async () => {
    const lockPath = lockPathIn();
    mkdirSync(join(lockPath, '..'), { recursive: true });
    plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'dead' });
    const markerPrefix = `${lockPath}.break-`;
    const paused = gate();
    const resume = gate();
    const realWriteFile = fsp.writeFile.bind(fsp);
    let pausedOnce = false;
    vi.spyOn(fsp, 'writeFile').mockImplementation(async (file, data, writeOptions) => {
      if (typeof file === 'string' && file.startsWith(markerPrefix) && !pausedOnce) {
        pausedOnce = true;
        paused.open();
        await resume.promise;
      }
      return realWriteFile(file, data, writeOptions);
    });
    const inside = new Set<string>();
    let maxConcurrent = 0;
    const critical = (name: string, hold: Promise<void>) => async (): Promise<void> => {
      inside.add(name);
      maxConcurrent = Math.max(maxConcurrent, inside.size);
      await hold;
      inside.delete(name);
    };
    const settled = Promise.resolve();
    const patient = { timeoutMs: 10_000, pollMs: 1 };

    const contender = createFileStoreLock({ lockPath, ...patient }).withLock(critical('C', settled));
    await paused.promise;
    await createFileStoreLock({ lockPath, ...patient }).withLock(critical('B', settled));
    const holds = gate();
    const holderEntered = gate();
    const holder = createFileStoreLock({ lockPath, ...patient }).withLock(async () => {
      holderEntered.open();
      await critical('D', holds.promise)();
    });
    await holderEntered.promise;
    resume.open();
    await new Promise((resolve) => setTimeout(resolve, 50));
    holds.open();
    await Promise.all([contender, holder]);

    expect(maxConcurrent).toBe(1);
  });
});
