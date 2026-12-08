import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { newRepository, transactionsDir, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField, tokensOf } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');

describe('status verb over a real repository: preflight', () => {
  it('answers one START invocation for the current candidate', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    await expect(
      run(worktree, ['status', '--agent=claude-code', '--locale=es', '--next-transition', '--json']),
    ).resolves.toMatchObject({
      isError: false,
      body: {
        action: 'execute',
        reason_code: 'fresh_target_ready',
        next_transition: { operation: 'review.start', command: expect.stringContaining('--locale=es') },
      },
    });
  });

  it('turns a refused preflight into a typed failure and keeps stops as wires', async () => {
    const worktree = newRepository();
    await expect(run(worktree, ['status'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'no_pending_changes' },
    });
    write(worktree, 'docs/readme.md', '# readme\nmore\n');
    await expect(run(worktree, ['status', '--lenses=risk', '--lenses-reason=why'])).resolves.toMatchObject({
      isError: true,
      body: { code: 'lenses_on_passive' },
    });
    await expect(run(worktree, ['status', '--contract=rdd.review-integration/v1'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'contract_unsupported' },
    });
  });
});

describe('status verb over a real repository: bound to a lineage', () => {
  it('answers a bound status for the live lineage and refuses nothing it can stop on', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const created = (await run(worktree, ['start', '--consent=granted'])).body;
    const lineage = stringField(created, 'lineage_id');
    const revision = stringField(created, 'revision');

    await expect(run(worktree, ['status', `--lineage=${lineage}`, `--revision=${revision}`])).resolves.toMatchObject({
      isError: false,
      body: { action: 'collect', lineage_id: lineage },
    });
    await expect(run(worktree, ['status', `--lineage=${lineage}`, '--revision=sha256:stale'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'stop', reason_code: 'revision_stale' },
    });
    await expect(run(worktree, ['status', '--lineage=review-unknown'])).resolves.toMatchObject({
      isError: false,
      body: { action: 'stop', reason_code: 'lineage_unknown' },
    });
    await expect(run(worktree, ['status', `--lineage=${lineage}`, '--target=v1:nonsense'])).resolves.toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'target_evidence_invalid', lineage_id: lineage },
    });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');
    const [otherEvidence] = tokensOf((await run(worktree, ['status'])).body).filter((token) =>
      token.startsWith('--target-evidence='),
    );
    await expect(run(worktree, ['status', `--lineage=${lineage}`, otherEvidence ?? ''])).resolves.toMatchObject({
      isError: false,
      body: { action: 'stop', reason_code: 'target_mismatch' },
    });
  });

  it('reports a thrown typed error as a failure envelope without its message', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const lineage = stringField((await run(worktree, ['start', '--consent=granted'])).body, 'lineage_id');
    const recordPath = join(transactionsDir(worktree), 'v2', lineage, 'review-state.json');
    rmSync(recordPath);
    writeFileSync(recordPath, '{ not json');

    const result = await run(worktree, ['status', `--lineage=${lineage}`]);

    expect(result).toMatchObject({
      isError: true,
      body: { operation: 'review.status', code: 'review_state_corrupt', lineage_id: lineage },
    });
    expect(JSON.stringify(result.body)).not.toContain(worktree);
  });
});
