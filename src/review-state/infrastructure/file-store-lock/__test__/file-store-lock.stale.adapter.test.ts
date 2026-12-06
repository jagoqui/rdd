import { existsSync, readdirSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import {
  deadPid,
  lockPathIn,
  overlapProbe,
  plantLock,
  quick,
  sandbox,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';
import { breakMarkerPath } from '#review-state/infrastructure/lock-break/break-marker-path/break-marker-path.ts';

afterAll(() => sandbox.cleanup());

describe('createFileStoreLock stale locks', () => {
  it('breaks a lock whose owner process on this host is gone and runs once', async () => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });

    await expect(createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'recovered')).resolves.toBe(
      'recovered',
    );

    expect(readdirSync(join(lockPath, '..'))).toEqual([]);
  });

  it('does not break a stale lock while a live waiter holds the break rights', async () => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    const text = plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    plantLock(breakMarkerPath(lockPath, text, 0), { pid: process.pid, host: hostname(), token: 'breaker' });

    await expect(createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'x')).rejects.toBeInstanceOf(
      ReviewStoreLockTimeout,
    );
    expect(existsSync(lockPath)).toBe(true);
    expect(existsSync(breakMarkerPath(lockPath, text, 0))).toBe(true);
  });

  it('takes over break rights abandoned by a breaker that died and cleans every marker', async () => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    const text = plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    plantLock(breakMarkerPath(lockPath, text, 0), { pid: deadPid(), host: hostname(), token: 'crashed-a' });
    plantLock(breakMarkerPath(lockPath, text, 1), { pid: deadPid(), host: hostname(), token: 'crashed-b' });

    await expect(createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'recovered')).resolves.toBe(
      'recovered',
    );

    expect(readdirSync(join(lockPath, '..'))).toEqual([]);
  });

  it('lets exactly one of many waiters recover a stale lock at a time', async () => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    const lock = createFileStoreLock({ lockPath, timeoutMs: 5000, pollMs: 1 });
    const probe = overlapProbe();

    await Promise.all(Array.from({ length: 10 }, () => lock.withLock(probe.critical)));

    expect(probe.overlaps()).toBe(0);
  });
});

describe('createFileStoreLock locks that stay held', () => {
  it.each([
    ['a live owner on this host', () => ({ pid: process.pid, host: hostname(), token: 't' })],
    ['an owner on another host', () => ({ pid: deadPid(), host: 'elsewhere.invalid', token: 't' })],
    ['an unreadable owner', () => 'not json'],
    ['an owner without a pid', () => ({ host: hostname(), token: 't' })],
    ['an owner that is not an object', () => '[1]'],
    ['an owner with a non-integer pid', () => ({ pid: 'x', host: hostname(), token: 't' })],
  ])('does not break a lock held by %s', async (_label, owner) => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    plantLock(lockPath, owner());

    await expect(createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'x')).rejects.toBeInstanceOf(
      ReviewStoreLockTimeout,
    );
    expect(existsSync(lockPath)).toBe(true);
  });

  it('treats a permission error from the liveness probe as a live owner', async () => {
    const lockPath = lockPathIn();
    await createFileStoreLock({ lockPath }).withLock(async () => undefined);
    plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('EPERM'), { code: 'EPERM' });
    });

    await expect(createFileStoreLock({ lockPath, ...quick }).withLock(async () => 'x')).rejects.toBeInstanceOf(
      ReviewStoreLockTimeout,
    );
  });
});
