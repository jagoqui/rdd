import { spawnSync } from 'node:child_process';
import { readdirSync, writeFileSync } from 'node:fs';
import { hostname } from 'node:os';
import { join } from 'node:path';

import { gate, newStore, requestFor, sandbox } from '#review-state/__test__/review-state-store.harness.ts';
import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';
import { createFileStoreLock } from '#review-state/infrastructure/file-store-lock/file-store-lock.adapter.ts';

afterAll(() => sandbox.cleanup());

describe('review state store on the real filesystem: the lock', () => {
  it('rejects with a typed timeout while another holder keeps the lock', async () => {
    const dir = sandbox.makeTempDir('rdd-review-state-');
    const started = gate();
    const release = gate();
    const held = createFileStoreLock({ lockPath: join(dir, 'v2', 'LOCK') }).withLock(() => {
      started.open();
      return release.promise;
    });
    await started.promise;
    const { store } = newStore(dir, 40);

    await expect(store.createOrReplayStart(requestFor())).rejects.toBeInstanceOf(ReviewStoreLockTimeout);

    release.open();
    await held;
    await expect(store.createOrReplayStart(requestFor())).resolves.toMatchObject({ kind: 'created' });
  });

  it('recovers a lock left behind by a process that no longer exists', async () => {
    const dir = sandbox.makeTempDir('rdd-review-state-');
    const { store } = newStore(dir);
    const { pid } = spawnSync(process.execPath, ['-e', '']);
    await createFileStoreLock({ lockPath: join(dir, 'v2', 'LOCK') }).withLock(async () => undefined);
    writeFileSync(join(dir, 'v2', 'LOCK'), JSON.stringify({ pid, host: hostname(), token: 'ghost' }));

    await expect(store.createOrReplayStart(requestFor())).resolves.toMatchObject({ kind: 'created' });

    expect(readdirSync(join(dir, 'v2')).filter((name) => name.startsWith('LOCK'))).toEqual([]);
  });
});
