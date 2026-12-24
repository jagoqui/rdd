import { readFileSync } from 'node:fs';

import {
  escalatedThenMoved,
  recoverExecute,
  recoverPreflight,
  signedRecovery,
} from '#__test__/compose-recover.harness.ts';
import { recordPath } from '#__test__/compose-repair.harness.ts';
import { readRecord, sandbox } from '#__test__/compose-review.harness.ts';
import { run } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

describe('recover over a real repository', () => {
  it('publishes a plan, creates the successor, leaves the predecessor untouched and replays exactly', async () => {
    const { worktree, lineage } = await escalatedThenMoved();
    const before = readFileSync(recordPath(worktree, lineage), 'utf8');

    const plan = await recoverPreflight(worktree, lineage, 'successor-1');

    expect(readFileSync(recordPath(worktree, lineage), 'utf8')).toBe(before);
    const authorization = signedRecovery(plan);
    const applied = await recoverExecute(worktree, lineage, 'successor-1', plan, authorization);
    expect(applied).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-recovered/v1',
        operation: 'review/recover',
        mode: 'execute',
        record: {
          status: 'recovered',
          lineage_id: 'successor-1',
          state: 'reviewing',
          predecessor_lineage: lineage,
          predecessor_revision: plan.predecessor_revision,
          disposition: 'escalated',
          replayed: false,
        },
      },
    });
    expect(readFileSync(recordPath(worktree, lineage), 'utf8')).toBe(before);
    expect(readRecord(worktree, 'successor-1')).toMatchObject({ state: { status: 'reviewing' } });

    const replayed = await recoverExecute(worktree, lineage, 'successor-1', plan, authorization);
    expect(replayed).toMatchObject({ isError: false, body: { record: { replayed: true } } });
  });

  it('refuses a second successor, a forged signature and a request that names no disposition', async () => {
    const { worktree, lineage } = await escalatedThenMoved();
    const plan = await recoverPreflight(worktree, lineage, 'successor-a');

    const forged = await recoverExecute(worktree, lineage, 'successor-a', plan, `${signedRecovery(plan)} `);
    expect(forged).toMatchObject({ isError: true, body: { code: 'authorization_mismatch' } });

    await recoverExecute(worktree, lineage, 'successor-a', plan, signedRecovery(plan));
    const otherPlan = await recoverPreflight(worktree, lineage, 'successor-b');
    const second = await recoverExecute(worktree, lineage, 'successor-b', otherPlan, signedRecovery(otherPlan));
    expect(second).toMatchObject({ isError: true, body: { code: 'predecessor_already_recovered' } });

    const missing = await run(worktree, ['recover', `--predecessor-lineage=${lineage}`, '--preflight']);
    expect(missing).toMatchObject({ isError: true, body: { code: 'request_invalid' } });
  });

  it('refuses to recover a lineage whose target did not move', async () => {
    const { worktree, lineage } = await (await import('#__test__/compose-repair.harness.ts')).escalated();

    const refused = await run(worktree, [
      'recover',
      `--predecessor-lineage=${lineage}`,
      '--successor-lineage=successor-c',
      '--disposition=escalated',
      '--preflight',
    ]);

    expect(refused).toMatchObject({ isError: true, body: { code: 'recovery_scope_unchanged' } });
  });
});
