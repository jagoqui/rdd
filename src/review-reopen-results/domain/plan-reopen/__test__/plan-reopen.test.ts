import { judgeReopen, reopenedState } from '#review-reopen-results/domain/plan-reopen/plan-reopen.ts';
import type { ReopenRequest } from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';
import type {
  ReopenableState,
  ReopenedRole,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const role = (name: string, lens: string | undefined, order: number): ReopenedRole => ({
  role: name,
  ...(lens === undefined ? {} : { lens }),
  order,
  subjectHash: `s${order}`,
  artifactDigest: `a${order}`,
  resultHash: `r${order}`,
});
const request = (lenses: ReopenRequest['quarantineLenses']): ReopenRequest => ({
  lineage: 'review-one',
  expectedRevision: DIGEST,
  target: DIGEST,
  reason: 'wrong input',
  actor: 'maintainer',
  quarantineLenses: lenses,
  prepare: false,
  maintainerAuthorization: '',
});
const UNCAPTURED: ReopenableState = {
  lineage: 'review-one',
  status: 'correction_required',
  worktree: '/repo',
  target: { identity: DIGEST },
  lenses: ['risk', 'reliability'],
};
const stateOf = (overrides: Partial<ReopenableState> = {}): ReopenableState => ({
  ...UNCAPTURED,
  capture: {
    phaseEpoch: 1,
    admittedRoles: [role('lens', 'risk', 0), role('lens', 'reliability', 1), role('refuter', undefined, 2)],
    fixFindingIds: ['f1'],
    correction: {},
    validatorAttempts: [],
  },
  ...overrides,
});

describe('judgeReopen', () => {
  it('removes the named lenses and the refuter that judged them, in capture order', () => {
    expect(judgeReopen(stateOf(), request(['reliability']))).toEqual({
      kind: 'judged',
      removed: [role('lens', 'reliability', 1), role('refuter', undefined, 2)],
    });
  });

  it('keeps only the hashes of what it removes, never the admitted payload', () => {
    const state = stateOf();
    const withPayload = state.capture?.admittedRoles.map((admitted) => ({
      ...admitted,
      value: { findings: ['secret'] },
    }));
    const loaded = {
      ...state,
      capture: {
        ...(state.capture ?? { phaseEpoch: 0, fixFindingIds: [], validatorAttempts: [] }),
        admittedRoles: withPayload ?? [],
      },
    };

    const judged = judgeReopen(loaded, request(['risk']));

    expect(JSON.stringify(judged)).not.toContain('secret');
  });

  it('reopens a validating review that never named a fix', () => {
    const state = stateOf({
      status: 'validating',
      capture: { phaseEpoch: 1, admittedRoles: [role('lens', 'risk', 0)], fixFindingIds: [], validatorAttempts: [] },
    });

    expect(judgeReopen(state, request(['risk']))).toMatchObject({ kind: 'judged' });
  });
});

describe('judgeReopen refusals', () => {
  it.each([
    ['another target', stateOf({ target: { identity: 'sha256:other' } }), 'target_mismatch'],
    ['a review without a capture', UNCAPTURED, 'state_ineligible'],
    ['a reviewing review', stateOf({ status: 'reviewing' }), 'state_ineligible'],
    ['an approved review', stateOf({ status: 'approved' }), 'state_ineligible'],
    [
      'a validating review that named a fix',
      stateOf({
        status: 'validating',
        capture: { phaseEpoch: 1, admittedRoles: [], fixFindingIds: ['f1'], validatorAttempts: [] },
      }),
      'state_ineligible',
    ],
    [
      'a validating review that proposed a correction',
      stateOf({
        status: 'validating',
        capture: { phaseEpoch: 1, admittedRoles: [], fixFindingIds: [], correction: {}, validatorAttempts: [] },
      }),
      'state_ineligible',
    ],
    [
      'an applied correction',
      stateOf({
        capture: {
          phaseEpoch: 1,
          admittedRoles: [],
          fixFindingIds: [],
          correction: { actualLines: 3 },
          validatorAttempts: [],
        },
      }),
      'state_ineligible',
    ],
    [
      'a validator attempt',
      stateOf({
        capture: { phaseEpoch: 1, admittedRoles: [], fixFindingIds: [], validatorAttempts: ['v1'] },
      }),
      'state_ineligible',
    ],
  ] as const)('refuses %s', (_name, state, reason) => {
    expect(judgeReopen(state, request(['risk']))).toEqual({ kind: 'refused', reason });
  });

  it('refuses a lens that was never admitted or is not selected', () => {
    expect(judgeReopen(stateOf(), request(['readability']))).toEqual({ kind: 'refused', reason: 'lens_not_admitted' });
    expect(judgeReopen(stateOf({ lenses: ['reliability'] }), request(['risk']))).toEqual({
      kind: 'refused',
      reason: 'lens_not_admitted',
    });
  });
});

describe('reopenedState', () => {
  const removed = [role('lens', 'reliability', 1), role('refuter', undefined, 2)];
  const seal = {
    previousRevision: DIGEST,
    reason: 'wrong input',
    actor: 'maintainer',
    quarantineLenses: ['reliability'],
    removed,
    reopenedAt: 'now',
  };

  it('returns to reviewing on the frozen target, bumps the phase and keeps the audit', () => {
    const next = reopenedState(stateOf(), seal);

    expect(next).toEqual({
      ...stateOf(),
      status: 'reviewing',
      capture: { phaseEpoch: 2, admittedRoles: [role('lens', 'risk', 0)], fixFindingIds: [], validatorAttempts: [] },
      resultReopens: [seal],
    });
  });

  it('appends to an earlier audit and leaves a record without capture unchanged', () => {
    const earlier = stateOf({ resultReopens: [seal] });

    expect(reopenedState(earlier, seal).resultReopens).toEqual([seal, seal]);
    expect(reopenedState(UNCAPTURED, seal)).toEqual(UNCAPTURED);
  });
});
