import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import {
  deadPid,
  lockPathIn,
  plantLock,
  sandbox,
} from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';

afterAll(() => sandbox.cleanup());

const CHILD = join(import.meta.dirname, 'file-store-lock.child.ts');
const PROCESSES = 6;
const ROUNDS = 3;

const runChild = (lockPath: string, counterPath: string): Promise<number | null> =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [CHILD, lockPath, counterPath, String(ROUNDS)], { stdio: 'ignore' });
    child.on('close', resolve);
  });

describe('createFileStoreLock across real processes', () => {
  it('serialises the critical section of concurrent processes that start over a stale lock', async () => {
    const lockPath = lockPathIn();
    mkdirSync(join(lockPath, '..'), { recursive: true });
    plantLock(lockPath, { pid: deadPid(), host: hostname(), token: 'ghost' });
    const counterPath = join(lockPath, '..', 'counter');
    writeFileSync(counterPath, '0');

    const codes = await Promise.all(Array.from({ length: PROCESSES }, () => runChild(lockPath, counterPath)));

    expect(codes).toEqual(Array.from({ length: PROCESSES }, () => 0));
    expect(Number(readFileSync(counterPath, 'utf8'))).toBe(PROCESSES * ROUNDS);
    expect(existsSync(`${counterPath}.overlap`)).toBe(false);
    expect(readdirSync(join(lockPath, '..')).filter((name) => name.startsWith('LOCK'))).toEqual([]);
  }, 60_000);
});
