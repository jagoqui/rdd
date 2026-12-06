import { spawnSync } from 'node:child_process';
import { utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

export const sandbox = createGitSandbox();
export const lockPathIn = (): string => join(sandbox.makeTempDir('rdd-lock-'), 'v2', 'LOCK');
export const quick = { timeoutMs: 60, pollMs: 5 };
export const deadPid = (): number => {
  const { pid } = spawnSync(process.execPath, ['-e', '']);
  return pid;
};
export const plantLock = (path: string, owner: object | string): string => {
  const text = typeof owner === 'string' ? owner : JSON.stringify(owner);
  writeFileSync(path, text);
  return text;
};
export const gate = () => {
  const control: { open: () => void } = { open: () => undefined };
  const promise = new Promise<void>((resolve) => {
    control.open = resolve;
  });
  return { promise, open: () => control.open() };
};

export const overlapProbe = () => {
  let active = 0;
  let overlaps = 0;
  return {
    critical: async (): Promise<void> => {
      active += 1;
      overlaps += active > 1 ? 1 : 0;
      await new Promise((resolve) => setTimeout(resolve, 1));
      active -= 1;
    },
    overlaps: (): number => overlaps,
  };
};

export const steppingClock = (start: number) => {
  const state = { time: start };
  return {
    now: (): number => state.time,
    sleep: async (ms: number): Promise<void> => {
      state.time += ms;
    },
  };
};

export const setModifiedAt = (path: string, epochMs: number): void => {
  utimesSync(path, epochMs / 1000, epochMs / 1000);
};
