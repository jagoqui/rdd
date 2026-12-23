import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';

import {
  escalatedThenMoved,
  recoverExecute,
  recoverPreflight,
  signedRecovery,
} from '#__test__/compose-recover.harness.ts';
import { newRepository, transactionsDir, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';

afterAll(() => sandbox.cleanup());

const tree = (directory: string): ReadonlyArray<string> =>
  readdirSync(directory, { recursive: true, withFileTypes: true }).map(({ name, parentPath }) =>
    join(parentPath, name),
  );

const validator = () => {
  const schema = PUBLISHED_SCHEMAS.get('rdd.review-authority-inspection/v1');
  if (schema === undefined) {
    throw new TypeError('the inspection schema is not published');
  }
  return new Ajv2020({ strict: true, allErrors: true }).compile(schema);
};

describe('inspect-authority verb over a real repository', () => {
  it('reports a repository that never reviewed as complete and valid, in the published shape', async () => {
    const worktree = newRepository();

    const result = await run(worktree, ['inspect-authority']);

    expect(result).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-authority-inspection/v1',
        operation: 'review/inspect-authority',
        complete: true,
        valid: true,
        edges: [],
        entry_diagnostics: [],
        sanctioned_exits: [],
      },
    });
    expect(validator()(result.body)).toBe(true);
  });

  it('counts a started lineage as loaded and names a damaged one without touching the store', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const lineage = stringField((await run(worktree, ['start', '--consent=granted'])).body, 'lineage_id');
    const broken = join(transactionsDir(worktree), 'v2', 'broken-entry');
    mkdirSync(broken, { recursive: true });
    writeFileSync(join(broken, 'review-state.json'), '{broken\n');
    const before = tree(transactionsDir(worktree));

    const result = await run(worktree, ['inspect-authority']);

    expect(result).toMatchObject({
      isError: false,
      body: {
        valid: true,
        totals: { compact_entries: 2, loaded_entries: 1, entry_diagnostics: 1 },
        entry_diagnostics: [{ lineage_id: 'broken-entry', problem: 'malformed_compact_state' }],
      },
    });
    expect(lineage).not.toBe('broken-entry');
    expect(validator()(result.body)).toBe(true);
    expect(tree(transactionsDir(worktree))).toEqual(before);
  });

  it('is not gated by the mode switch and is deterministic', async () => {
    const worktree = newRepository();
    await run(worktree, ['mode', 'disable', '--scope=clone']);

    const first = await run(worktree, ['inspect-authority']);
    const second = await run(worktree, ['inspect-authority']);

    expect(first.isError).toBe(false);
    expect(second).toEqual(first);
  });

  it('refuses any flag, since the verb takes none', async () => {
    await expect(run(newRepository(), ['inspect-authority', '--lineage=x'])).resolves.toMatchObject({ isError: true });
  });
});

describe('inspect-authority verb over a recovered repository', () => {
  it('reports the recovery edge a recover left and flags it when the predecessor is quarantined away', async () => {
    const { worktree, lineage } = await escalatedThenMoved();
    const plan = await recoverPreflight(worktree, lineage, 'successor-1');
    await recoverExecute(worktree, lineage, 'successor-1', plan, signedRecovery(plan));

    const sound = await run(worktree, ['inspect-authority']);

    expect(sound).toMatchObject({
      isError: false,
      body: {
        valid: true,
        totals: { edges: 1, valid_edges: 1, invalid_edges: 0 },
        edges: [
          {
            predecessor_lineage_id: lineage,
            successor_lineage_id: 'successor-1',
            valid: true,
            problems: [],
            anomaly_classes: [],
          },
        ],
        sanctioned_exits: [],
      },
    });
    expect(validator()(sound.body)).toBe(true);

    rmSync(join(transactionsDir(worktree), 'v2', lineage), { recursive: true, force: true });
    const broken = await run(worktree, ['inspect-authority']);

    expect(broken).toMatchObject({
      body: {
        valid: false,
        edges: [{ valid: false, problems: ['missing predecessor'] }],
        sanctioned_exits: [{ successor_lineage_id: 'successor-1', operation: 'review abandon' }],
      },
    });
    expect(validator()(broken.body)).toBe(true);
  });
});
