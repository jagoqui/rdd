import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createTerminalConsumptionRecorder } from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.adapter.ts';
import { createTerminalConsumptionStore } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const root = mkdtempSync(join(tmpdir(), 'rdd-consumption-recorder-'));
const IDENTITY = `sha256:${'a'.repeat(64)}`;
const options = { fs: createNodeRepositoryFs(), reviewTransactionsDir: root, repositoryRoot: '/repo' };

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('terminal consumption recorder', () => {
  it('publishes a fact the store honours only after the lineage directory is gone', async () => {
    const lineageDir = join(root, 'v2', 'lineage-one');
    mkdirSync(lineageDir, { recursive: true });
    const store = createTerminalConsumptionStore(options);

    await createTerminalConsumptionRecorder(options).record({ identity: IDENTITY, lineage: 'lineage-one' });

    await expect(store.isConsumed(IDENTITY)).resolves.toBe(false);
    rmSync(lineageDir, { recursive: true });
    await expect(store.isConsumed(IDENTITY)).resolves.toBe(true);
  });

  it('does not bind another repository', async () => {
    const other = createTerminalConsumptionStore({ ...options, repositoryRoot: '/other' });

    await expect(other.isConsumed(IDENTITY)).resolves.toBe(false);
  });
});
