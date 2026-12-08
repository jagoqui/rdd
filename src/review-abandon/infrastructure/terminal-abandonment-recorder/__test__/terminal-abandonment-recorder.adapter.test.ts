import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createTerminalAbandonmentRecorder } from '#review-abandon/infrastructure/terminal-abandonment-recorder/terminal-abandonment-recorder.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const root = mkdtempSync(join(tmpdir(), 'rdd-abandonment-recorder-'));

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('terminal abandonment recorder', () => {
  it('writes the minimal record under abandoned/v1 named after the lineage', async () => {
    const body = {
      schema: 'rdd.review-abandoned-record/v1',
      lineage: 'review-one',
      reason: 'retired_schema',
      actor: 'maintainer',
      abandonedAt: '2026-12-07T10:00:00.000Z',
      status: 'invalidated',
      targetIdentity: `sha256:${'a'.repeat(64)}`,
    } as const;

    await createTerminalAbandonmentRecorder({ fs: createNodeRepositoryFs(), reviewTransactionsDir: root }).record(body);

    expect(JSON.parse(readFileSync(join(root, 'abandoned', 'v1', 'review-one.json'), 'utf8'))).toEqual(body);
  });
});
