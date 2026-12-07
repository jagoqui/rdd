import { invalidatePristine } from '#review-invalidate/application/invalidate-pristine/invalidate-pristine.use-case.ts';
import type { InvalidatePorts, InvalidationWrite } from '#review-invalidate/application/ports/invalidate-ports.port.ts';
import type { InvalidatableRecord } from '#review-invalidate/domain/is-pristine/is-pristine.model.ts';

const REVISION = `sha256:${'b'.repeat(64)}`;
const NEXT = `sha256:${'c'.repeat(64)}`;
const request = { lineage: 'review-a', expectedRevision: REVISION, reason: 'wrong target' };
const reviewing: InvalidatableRecord = { revision: REVISION, state: { lineage: 'review-a', status: 'reviewing' } };

const setup = (record: InvalidatableRecord | undefined, write: InvalidationWrite, enabled = true) => {
  const writes: Array<string> = [];
  const ports: InvalidatePorts = {
    mode: { isEnabled: async () => enabled },
    store: {
      read: async () => record,
      markInvalidated: async (_lineage, revision, reason) => {
        writes.push(`${revision}:${reason}`);
        return write;
      },
    },
  };
  return { ports, writes };
};

describe('invalidatePristine', () => {
  it('invalidates a pristine reviewing record with the exact revision and the reason', async () => {
    const { ports, writes } = setup(reviewing, { kind: 'invalidated', revision: NEXT });

    await expect(invalidatePristine(ports, request)).resolves.toMatchObject({
      kind: 'invalidated',
      wire: { lineage_id: 'review-a', state: 'invalidated', store_revision: NEXT },
    });
    expect(writes).toEqual([`${REVISION}:wrong target`]);
  });

  it('refuses while RDD is off and for a malformed request, before reading anything', async () => {
    await expect(invalidatePristine(setup(reviewing, { kind: 'stale' }, false).ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'rdd_disabled',
    });
    await expect(
      invalidatePristine(setup(reviewing, { kind: 'stale' }).ports, { ...request, reason: '' }),
    ).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'reason',
    });
  });

  it.each([
    ['an unknown lineage', undefined, 'authority_absent'],
    ['another revision', { ...reviewing, revision: `sha256:${'d'.repeat(64)}` }, 'revision_stale'],
    ['an approved record', { ...reviewing, state: { lineage: 'review-a', status: 'approved' } }, 'not_pristine'],
    [
      'a record with admitted work',
      {
        ...reviewing,
        state: {
          lineage: 'review-a',
          status: 'reviewing',
          capture: { phaseEpoch: 0, admittedRoles: [{}], fixFindingIds: [], validatorAttempts: [], unachievable: [] },
        },
      },
      'not_pristine',
    ],
  ])('refuses %s and writes nothing', async (_name, record, reason) => {
    const { ports, writes } = setup(record, { kind: 'invalidated', revision: NEXT });

    await expect(invalidatePristine(ports, request)).resolves.toEqual({ kind: 'refused', reason });
    expect(writes).toEqual([]);
  });

  it('maps a write that lost the compare-and-set or found the record gone', async () => {
    await expect(invalidatePristine(setup(reviewing, { kind: 'stale' }).ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'revision_stale',
    });
    await expect(invalidatePristine(setup(reviewing, { kind: 'missing' }).ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });
});
