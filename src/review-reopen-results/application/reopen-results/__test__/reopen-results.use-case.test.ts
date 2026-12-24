import type { ReopenPorts, ReopenReplaceOutcome } from '#review-reopen-results/application/ports/reopen-ports.port.ts';
import { reopenResults } from '#review-reopen-results/application/reopen-results/reopen-results.use-case.ts';
import { renderReopenBinding } from '#review-reopen-results/domain/render-reopen-binding/render-reopen-binding.ts';
import type { RawReopenRequest } from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';
import type {
  ReopenableRecord,
  ReopenableState,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const NEXT = `sha256:${'b'.repeat(64)}`;
const removedRole = { role: 'lens', lens: 'risk', order: 0, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' };
const state: ReopenableState = {
  lineage: 'review-one',
  status: 'correction_required',
  worktree: '/repo',
  target: { identity: DIGEST },
  lenses: ['risk'],
  capture: { phaseEpoch: 0, admittedRoles: [removedRole], fixFindingIds: [], validatorAttempts: [] },
};
const raw: RawReopenRequest = {
  lineage: 'review-one',
  expectedRevision: DIGEST,
  target: DIGEST,
  reason: 'wrong input',
  actor: 'maintainer',
  quarantineLens: 'risk',
};
const request = { reason: 'wrong input', actor: 'maintainer', quarantineLenses: ['risk'] };
const signed = renderReopenBinding(DIGEST, state, [removedRole], request);

const harness = (
  record: ReopenableRecord<ReopenableState> | undefined,
  outcome?: ReopenReplaceOutcome<ReopenableState>,
) => {
  const replaced: Array<ReopenableState> = [];
  const ports: ReopenPorts<ReopenableState> = {
    store: {
      read: () => Promise.resolve(record),
      replace: (_lineage, _revision, next) => {
        replaced.push(next);
        return Promise.resolve(outcome ?? { kind: 'replaced', record: { revision: NEXT, state: next } });
      },
    },
    clock: { now: () => new Date('2026-12-23T00:00:00.000Z') },
  };
  return { ports, replaced };
};

describe('reopenResults', () => {
  it('previews the authorization to sign without touching the record', async () => {
    const { ports, replaced } = harness({ revision: DIGEST, state });

    const outcome = await reopenResults(ports, { ...raw, prepare: 'true' });

    expect(outcome).toMatchObject({
      kind: 'prepared',
      wire: { prepared: true, plan: { required_maintainer_authorization: signed } },
    });
    expect(replaced).toEqual([]);
  });

  it('reopens the lineage once the maintainer signs what it removes', async () => {
    const { ports, replaced } = harness({ revision: DIGEST, state });

    const outcome = await reopenResults(ports, { ...raw, maintainerAuthorization: signed });

    expect(outcome).toMatchObject({
      kind: 'reopened',
      wire: { record: { lineage_id: 'review-one', previous_revision: DIGEST, revision: NEXT, replayed: false } },
    });
    expect(replaced).toHaveLength(1);
    expect(replaced[0]).toMatchObject({ status: 'reviewing', capture: { phaseEpoch: 1, admittedRoles: [] } });
    expect(replaced[0]?.resultReopens).toEqual([
      {
        previousRevision: DIGEST,
        reason: 'wrong input',
        actor: 'maintainer',
        quarantineLenses: ['risk'],
        removed: [removedRole],
        reopenedAt: '2026-12-23T00:00:00.000Z',
      },
    ]);
  });

  it('refuses a wrong authorization and changes nothing', async () => {
    const { ports, replaced } = harness({ revision: DIGEST, state });

    expect(await reopenResults(ports, { ...raw, maintainerAuthorization: 'forged' })).toEqual({
      kind: 'refused',
      reason: 'authorization_mismatch',
    });
    expect(replaced).toEqual([]);
  });
});

describe('reopenResults refusals', () => {
  it('refuses a malformed request before reading the store', async () => {
    const { ports } = harness(undefined);

    expect(await reopenResults(ports, { ...raw, lineage: 'No' })).toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'lineage',
    });
  });

  it('refuses an absent lineage and a record the judge cannot reopen', async () => {
    expect(await reopenResults(harness(undefined).ports, { ...raw, prepare: 'true' })).toMatchObject({
      reason: 'authority_absent',
    });
    expect(
      await reopenResults(harness({ revision: DIGEST, state: { ...state, status: 'approved' } }).ports, {
        ...raw,
        prepare: 'true',
      }),
    ).toMatchObject({
      reason: 'state_ineligible',
    });
  });

  it('refuses a stale revision, and a CAS that lost the race', async () => {
    const live = harness({ revision: NEXT, state });
    const lost = harness({ revision: DIGEST, state }, { kind: 'stale', revision: NEXT });
    const gone = harness({ revision: DIGEST, state }, { kind: 'missing' });

    expect(await reopenResults(live.ports, { ...raw, prepare: 'true' })).toMatchObject({ reason: 'revision_stale' });
    expect(await reopenResults(lost.ports, { ...raw, maintainerAuthorization: signed })).toMatchObject({
      reason: 'revision_stale',
    });
    expect(await reopenResults(gone.ports, { ...raw, maintainerAuthorization: signed })).toMatchObject({
      reason: 'authority_absent',
    });
  });
});

describe('reopenResults replay', () => {
  describe('an exact repeat of an applied reopen', () => {
    const applied: ReopenableState = {
      ...state,
      status: 'reviewing',
      resultReopens: [{ ...request, previousRevision: DIGEST, removed: [removedRole], reopenedAt: 'then' }],
    };

    it('answers replayed with the live revision and writes nothing', async () => {
      const { ports, replaced } = harness({ revision: NEXT, state: applied });

      const outcome = await reopenResults(ports, { ...raw, maintainerAuthorization: signed });

      expect(outcome).toMatchObject({
        kind: 'reopened',
        wire: { record: { previous_revision: DIGEST, revision: NEXT, replayed: true } },
      });
      expect(replaced).toEqual([]);
    });

    it('reports the live status, not the one the reopen produced', async () => {
      const { ports } = harness({ revision: NEXT, state: { ...applied, status: 'approved' } });

      const outcome = await reopenResults(ports, { ...raw, maintainerAuthorization: signed });

      expect(outcome).toMatchObject({ kind: 'reopened', wire: { record: { state: 'approved', replayed: true } } });
    });

    it.each([
      ['another reason', { reason: 'other' }],
      ['another actor', { actor: 'someone-else' }],
      ['other lenses', { quarantineLens: 'risk\0reliability' }],
      ['a preview', { prepare: 'true', maintainerAuthorization: undefined }],
      ['a forged authorization', { maintainerAuthorization: 'forged' }],
      ['another target', { target: `sha256:${'9'.repeat(64)}` }],
    ])('is stale for %s', async (_name, override) => {
      const { ports } = harness({ revision: NEXT, state: applied });

      expect(await reopenResults(ports, { ...raw, maintainerAuthorization: signed, ...override })).toMatchObject({
        reason: 'revision_stale',
      });
    });
  });
});
