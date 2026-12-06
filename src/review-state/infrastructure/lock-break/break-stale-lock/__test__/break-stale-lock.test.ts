import { existsSync, promises as fsp, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import {
  deadPid,
  plantLock,
  sandbox,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { breakMarkerPath } from '#review-state/infrastructure/lock-break/break-marker-path/break-marker-path.ts';
import { breakStaleLock } from '#review-state/infrastructure/lock-break/break-stale-lock/break-stale-lock.ts';

afterAll(() => sandbox.cleanup());

const CLAIM = JSON.stringify({ pid: process.pid, host: hostname(), token: 'breaker' });
const request = (lockPath: string) => ({ lockPath, claimText: CLAIM, clock: { now: () => Date.now(), graceMs: 1000 } });
const staleLock = () => {
  const directory = sandbox.makeTempDir('rdd-break-');
  mkdirSync(directory, { recursive: true });
  const lockPath = join(directory, 'LOCK');
  const text = plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
  return { directory, lockPath, text };
};

describe('breakStaleLock', () => {
  it('removes a stale lock and leaves no marker behind', async () => {
    const { directory, lockPath } = staleLock();

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(true);

    expect(readdirSync(directory)).toEqual([]);
  });

  it('answers false and claims nothing when the lock is held by a live owner', async () => {
    const directory = sandbox.makeTempDir('rdd-break-');
    const lockPath = join(directory, 'LOCK');
    plantLock(lockPath, { pid: process.pid, host: hostname(), token: 'live' });

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(false);

    expect(readdirSync(directory)).toEqual(['LOCK']);
  });

  it('answers false when there is no lock', async () => {
    await expect(breakStaleLock(request(join(sandbox.makeTempDir('rdd-break-'), 'LOCK')))).resolves.toBe(false);
  });

  it('answers false while a live breaker holds the break rights', async () => {
    const { lockPath, text } = staleLock();
    plantLock(breakMarkerPath(lockPath, text, 0), { pid: process.pid, host: hostname(), token: 'other' });

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(false);

    expect(existsSync(lockPath)).toBe(true);
  });

  it('claims the next generation after abandoned markers and removes them with its own', async () => {
    const { directory, lockPath, text } = staleLock();
    plantLock(breakMarkerPath(lockPath, text, 0), { pid: deadPid(), host: hostname(), token: 'crashed' });

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(true);

    expect(readdirSync(directory)).toEqual([]);
  });
});

describe('breakStaleLock under interference', () => {
  it('keeps abandoned markers when it did not remove the lock', async () => {
    const { lockPath, text } = staleLock();
    const abandoned = breakMarkerPath(lockPath, text, 0);
    plantLock(abandoned, { pid: deadPid(), host: hostname(), token: 'crashed' });
    const realWriteFile = fsp.writeFile.bind(fsp);
    vi.spyOn(fsp, 'writeFile').mockImplementation(async (file, data, options) => {
      plantLock(lockPath, { pid: process.pid, host: hostname(), token: 'live-now' });
      return realWriteFile(file, data, options);
    });

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(false);

    expect(existsSync(abandoned)).toBe(true);
    expect(existsSync(breakMarkerPath(lockPath, text, 1))).toBe(false);
  });

  it('never removes a lock that changed after it decided it was stale', async () => {
    const { lockPath, text } = staleLock();
    const realWriteFile = fsp.writeFile.bind(fsp);
    vi.spyOn(fsp, 'writeFile').mockImplementation(async (file, data, options) => {
      plantLock(lockPath, { pid: process.pid, host: hostname(), token: 'live-now' });
      return realWriteFile(file, data, options);
    });

    await expect(breakStaleLock(request(lockPath))).resolves.toBe(false);

    expect(JSON.parse(readFileSync(lockPath, 'utf8')).token).toBe('live-now');
    expect(existsSync(breakMarkerPath(lockPath, text, 0))).toBe(false);
  });

  it('releases its marker when removing the lock fails', async () => {
    const { directory, lockPath } = staleLock();
    const realRm = fsp.rm.bind(fsp);
    vi.spyOn(fsp, 'rm').mockImplementation(async (path, options) => {
      if (path === lockPath) {
        throw new Error('disk failure');
      }
      return realRm(path, options);
    });

    await expect(breakStaleLock(request(lockPath))).rejects.toThrow('disk failure');

    expect(readdirSync(directory)).toEqual(['LOCK']);
  });
});
