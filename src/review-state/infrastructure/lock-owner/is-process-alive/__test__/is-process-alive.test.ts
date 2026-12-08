import { spawnSync } from 'node:child_process';

import { isProcessAlive } from '#review-state/infrastructure/lock-owner/is-process-alive/is-process-alive.ts';

describe('isProcessAlive', () => {
  it('sees the current process as alive', () => {
    expect(isProcessAlive(process.pid)).toBe(true);
  });

  it('sees a process that already exited as gone', () => {
    expect(isProcessAlive(spawnSync(process.execPath, ['-e', '']).pid)).toBe(false);
  });

  it('keeps a process it may not signal as alive', () => {
    vi.spyOn(process, 'kill').mockImplementation(() => {
      throw Object.assign(new Error('EPERM'), { code: 'EPERM' });
    });

    expect(isProcessAlive(1)).toBe(true);
  });
});
