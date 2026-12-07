import { Ajv2020 } from 'ajv/dist/2020.js';

import {
  bound,
  disableClone,
  invalidate,
  newRepository,
  readRecord,
  sandbox,
  start,
  stringField,
  write,
} from '#__test__/compose-review.harness.ts';
import invalidatedSchema from '#review-invalidate/domain/invalidated-wire/rdd-review-invalidated.schema.json' with {
  type: 'json',
};

afterAll(() => sandbox.cleanup());

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(invalidatedSchema);

const reviewing = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const created = await start(worktree, { consent: 'granted' });
  return {
    worktree,
    lineage: stringField(created, 'lineage_id'),
    revision: stringField(created, 'revision'),
  };
};

describe('invalidate over a real repository', () => {
  it('invalidates a pristine reviewing record, keeps the reason and frees the target for a new review', async () => {
    const { worktree, lineage, revision } = await reviewing();

    const outcome = await invalidate(worktree, { lineage, expectedRevision: revision, reason: 'wrong target' });

    expect(outcome).toMatchObject({ kind: 'invalidated', wire: { lineage_id: lineage, state: 'invalidated' } });
    expect(validate(outcome.kind === 'invalidated' ? outcome.wire : undefined), JSON.stringify(validate.errors)).toBe(
      true,
    );
    expect(readRecord(worktree, lineage)).toMatchObject({
      state: { status: 'invalidated', invalidationReason: 'wrong target' },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({ reason_code: 'manual_intervention_required' });
    await expect(start(worktree, { consent: 'granted' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'manual_intervention_required',
      lineage_id: lineage,
    });
  });

  it('refuses a stale revision, an unknown lineage and a replay without changing the record', async () => {
    const { worktree, lineage, revision } = await reviewing();
    const before = readRecord(worktree, lineage);

    await expect(
      invalidate(worktree, { lineage, expectedRevision: `sha256:${'0'.repeat(64)}`, reason: 'why' }),
    ).resolves.toEqual({ kind: 'refused', reason: 'revision_stale' });
    await expect(
      invalidate(worktree, { lineage: 'review-unknown', expectedRevision: revision, reason: 'why' }),
    ).resolves.toEqual({ kind: 'refused', reason: 'authority_absent' });
    expect(readRecord(worktree, lineage)).toEqual(before);

    await invalidate(worktree, { lineage, expectedRevision: revision, reason: 'why' });
    await expect(invalidate(worktree, { lineage, expectedRevision: revision, reason: 'why' })).resolves.toMatchObject({
      kind: 'refused',
    });
  });

  it('refuses while the clone switch is off', async () => {
    const { worktree, lineage, revision } = await reviewing();
    await disableClone(worktree);

    await expect(invalidate(worktree, { lineage, expectedRevision: revision, reason: 'why' })).resolves.toEqual({
      kind: 'refused',
      reason: 'rdd_disabled',
    });
    expect(readRecord(worktree, lineage)).toMatchObject({ state: { status: 'reviewing' } });
  });
});
