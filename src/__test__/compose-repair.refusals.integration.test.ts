import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  escalated,
  execute,
  preflightOf,
  recordPath,
  replaceState,
  signed,
  validator,
} from '#__test__/compose-repair.harness.ts';
import { sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';
import { run } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

describe('repair refusals over a real repository', () => {
  it('refuses an authorization that does not match the plan and leaves the lineage in place', async () => {
    const fixture = await escalated();
    const plan = await preflightOf(fixture);

    const refused = await execute(fixture, plan, 'not what the preflight asked to sign');

    expect(refused).toMatchObject({
      isError: true,
      body: { operation: 'review.repair', code: 'authorization_mismatch' },
    });
    expect(existsSync(recordPath(fixture.worktree, fixture.lineage))).toBe(true);
  });

  it('refuses a plan the store outgrew between the preflight and the execution', async () => {
    const fixture = await escalated();
    const plan = await preflightOf(fixture);
    replaceState(fixture.worktree, fixture.lineage, { ...fixture.state, changedLines: fixture.state.changedLines + 1 });

    const refused = await execute(fixture, plan, signed(plan));

    expect(refused).toMatchObject({ isError: true, body: { code: 'plan_stale' } });
    expect(existsSync(recordPath(fixture.worktree, fixture.lineage))).toBe(true);
  });

  it('refuses a lineage that is not a rejected-validator terminal and one that does not exist', async () => {
    const fixture = await escalated();
    const { capture } = fixture.state;
    if (capture === undefined) {
      throw new TypeError('expected a captured state');
    }
    replaceState(fixture.worktree, fixture.lineage, {
      ...fixture.state,
      capture: { ...capture, admittedRoles: [validator('passed')] },
    });

    const ineligible = await run(fixture.worktree, ['repair', `--lineage=${fixture.lineage}`, '--preflight']);
    const absent = await run(fixture.worktree, ['repair', '--lineage=review-missing', '--preflight']);

    expect(ineligible).toMatchObject({ isError: true, body: { code: 'lineage_not_repairable' } });
    expect(absent).toMatchObject({ isError: true, body: { code: 'authority_absent' } });
  });

  it('derives no plan from a store holding an entry it cannot read', async () => {
    const fixture = await escalated();
    writeFileSync(join(transactionsDir(fixture.worktree), 'v2', 'stray-file'), 'x');

    const refused = await run(fixture.worktree, ['repair', `--lineage=${fixture.lineage}`, '--preflight']);

    expect(refused).toMatchObject({ isError: true, body: { code: 'plan_not_derivable' } });
  });

  it('names the missing field of an execution', async () => {
    const fixture = await escalated();

    const refused = await run(fixture.worktree, ['repair', `--lineage=${fixture.lineage}`]);

    expect(refused).toMatchObject({ isError: true, body: { code: 'request_invalid' } });
  });
});
