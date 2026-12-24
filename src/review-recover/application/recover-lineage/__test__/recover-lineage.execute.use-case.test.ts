import {
  created,
  flags,
  otherAuthority,
  portsOf,
  raw,
  readWith,
  storedRecord,
} from '#review-recover/application/recover-lineage/__test__/recover-lineage.harness.ts';
import { recoverLineage } from '#review-recover/application/recover-lineage/recover-lineage.use-case.ts';

describe('recoverLineage: authority checks', () => {
  it('refuses a predecessor that moved past the revision the maintainer read', async () => {
    const { ports, createSuccessor } = portsOf();

    await expect(
      recoverLineage(ports, { ...raw, expectedPredecessorRevision: `sha256:${'b'.repeat(64)}` }, flags),
    ).resolves.toEqual({ kind: 'refused', reason: 'revision_stale' });
    expect(createSuccessor).not.toHaveBeenCalled();
  });

  it.each([
    ['another actor', { actor: 'someone-else' }],
    ['another reason', { reason: 'other' }],
    ['another successor id', { successorLineage: 'other-succ' }],
    ['another disposition', { disposition: 'invalidated' }],
    ['no signature', { maintainerAuthorization: 'x' }],
  ])('refuses an authorization that does not bind %s', async (_label, override) => {
    const { ports, createSuccessor } = portsOf();

    const outcome = await recoverLineage(ports, { ...raw, ...override }, flags);

    expect(outcome).toMatchObject({ kind: 'refused' });
    expect(createSuccessor).not.toHaveBeenCalled();
  });
});

describe('recoverLineage: replay and store answers', () => {
  it('answers an exact repeat from the stored successor without writing', async () => {
    const stored = created();
    const { ports, createSuccessor } = portsOf({}, readWith(storedRecord(stored)));

    await expect(recoverLineage(ports, raw, flags)).resolves.toMatchObject({
      kind: 'recovered',
      wire: { record: { replayed: true, recovered_at: 'then' } },
    });
    expect(createSuccessor).not.toHaveBeenCalled();
  });

  it('leaves a successor id held by another authority to the store, which reports it occupied', async () => {
    const other = created();
    const record = other.kind === 'created' ? other.record : undefined;
    const { ports, createSuccessor } = portsOf({}, readWith(record && otherAuthority(record)));
    createSuccessor.mockResolvedValue({ kind: 'occupied', lineage: 'succ' });

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({ kind: 'refused', reason: 'successor_occupied' });
  });

  it('answers a concurrent exact repeat as a replay when the winner stored the same authority a moment later', async () => {
    const winner = storedRecord(created());
    let reads = 0;
    const { ports, createSuccessor } = portsOf({}, async (lineage) => {
      if (lineage === 'pred') {
        return readWith(undefined)(lineage);
      }
      reads += 1;
      return reads === 1 ? undefined : winner;
    });
    createSuccessor.mockResolvedValue({ kind: 'occupied', lineage: 'succ' });

    await expect(recoverLineage(ports, raw, flags)).resolves.toMatchObject({
      kind: 'recovered',
      wire: { record: { replayed: true, recovered_at: 'then' } },
    });
  });

  it.each([
    ['predecessor_missing', { kind: 'predecessor_missing' }, 'authority_absent'],
    ['predecessor_stale', { kind: 'predecessor_stale', revision: 'sha256:x' }, 'revision_stale'],
    ['already_recovered', { kind: 'already_recovered', lineage: 'first' }, 'predecessor_already_recovered'],
    ['occupied', { kind: 'occupied', lineage: 'succ' }, 'successor_occupied'],
  ] as const)('maps a %s store answer to %s', async (_label, answer, reason) => {
    const { ports, createSuccessor } = portsOf();
    createSuccessor.mockResolvedValue(answer);

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({ kind: 'refused', reason });
  });

  it('marks a store replay as a replay', async () => {
    const { ports, createSuccessor } = portsOf();
    const answer = created();
    createSuccessor.mockResolvedValue(answer.kind === 'created' ? { kind: 'replayed', record: answer.record } : answer);

    await expect(recoverLineage(ports, raw, flags)).resolves.toMatchObject({
      wire: { record: { replayed: true } },
    });
  });

  it('refuses to answer from a stored successor that carries no recovery provenance', async () => {
    const { ports, createSuccessor } = portsOf();
    createSuccessor.mockResolvedValue(created(false));

    await expect(recoverLineage(ports, raw, flags)).resolves.toEqual({ kind: 'refused', reason: 'authority_absent' });
  });
});
