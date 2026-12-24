import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { escalated, execute, preflightOf, recordPath, signed } from '#__test__/compose-repair.harness.ts';
import { sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';

afterAll(() => sandbox.cleanup());

describe('repair over a real repository', () => {
  it('publishes a plan without touching the store, then quarantines the lineage and replays exactly', async () => {
    const fixture = await escalated();
    const before = readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8');

    const plan = await preflightOf(fixture);

    expect(readFileSync(recordPath(fixture.worktree, fixture.lineage), 'utf8')).toBe(before);
    expect(plan).toMatchObject({
      anomaly_class: 'rejected_targeted_validator_terminal',
      lineage_id: fixture.lineage,
      retained_verdict: { order: 4, result_hash: `sha256:${'3'.repeat(64)}` },
    });
    const applied = await execute(fixture, plan, signed(plan));
    expect(applied).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-repaired/v1',
        operation: 'review/repair',
        mode: 'execute',
        record: { status: 'committed', lineage_id: fixture.lineage, plan_digest: plan.plan_digest, replayed: false },
      },
    });
    expect(existsSync(join(transactionsDir(fixture.worktree), 'v2', fixture.lineage))).toBe(false);
    const quarantine = join(transactionsDir(fixture.worktree), 'quarantine');
    const [directory] = readdirSync(quarantine);
    expect(directory).toMatch(new RegExp(`^repair-${fixture.lineage}-`, 'u'));
    expect(readFileSync(join(quarantine, directory ?? '', 'residue', 'review-state.json'), 'utf8')).toBe(before);

    const replayed = await execute(fixture, plan, signed(plan));
    expect(replayed).toMatchObject({ isError: false, body: { record: { replayed: true } } });
    expect(readdirSync(quarantine)).toHaveLength(1);

    const forged = await execute(fixture, plan, `${signed(plan)} `);
    expect(forged).toMatchObject({ isError: true, body: { code: 'authorization_mismatch' } });
  });
});
