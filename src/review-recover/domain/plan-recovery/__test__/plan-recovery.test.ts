import { buildSuccessorRequest, judgeRecovery } from '#review-recover/domain/plan-recovery/plan-recovery.ts';
import type {
  RecoverableState,
  RecoverTarget,
} from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';

const target = (overrides: Partial<RecoverTarget> = {}): RecoverTarget => ({
  kind: 'current-changes',
  baseTree: 'base',
  candidateTree: 'tree-b',
  identity: 'sha256:b',
  pathsDigest: 'paths',
  ...overrides,
});
const moved = target();
const predecessorTarget = target({ candidateTree: 'tree-a', identity: 'sha256:a' });
const state = (overrides: Partial<RecoverableState> = {}): RecoverableState => ({
  lineage: 'pred',
  status: 'escalated',
  worktree: '/repo',
  target: predecessorTarget,
  tier: 'medium',
  lenses: ['risk', 'reliability'],
  consentChannel: 'relay',
  ...overrides,
});

describe('judgeRecovery', () => {
  it.each([
    ['scope_changed', 'approved'],
    ['invalidated', 'invalidated'],
    ['escalated', 'escalated'],
  ] as const)('accepts a %s recovery of a %s predecessor whose scope moved', (disposition, status) => {
    expect(judgeRecovery(state({ status }), disposition, moved)).toEqual({ kind: 'eligible' });
  });

  it.each([
    ['scope_changed', 'escalated'],
    ['scope_changed', 'reviewing'],
    ['scope_changed', 'correction_required'],
    ['invalidated', 'approved'],
    ['invalidated', 'validating'],
    ['escalated', 'invalidated'],
    ['escalated', 'reviewing'],
  ] as const)('refuses a %s recovery of a %s predecessor as not recoverable', (disposition, status) => {
    expect(judgeRecovery(state({ status }), disposition, moved)).toEqual({
      kind: 'refused',
      reason: 'lineage_not_recoverable',
    });
  });

  it('refuses a predecessor whose review never had a consent channel', () => {
    expect(judgeRecovery(state({ status: 'approved', consentChannel: 'none' }), 'scope_changed', moved)).toEqual({
      kind: 'refused',
      reason: 'lineage_not_recoverable',
    });
  });

  it('refuses a scope_changed recovery whose target identity did not move', () => {
    expect(judgeRecovery(state({ status: 'approved' }), 'scope_changed', predecessorTarget)).toEqual({
      kind: 'refused',
      reason: 'recovery_scope_unchanged',
    });
  });

  it.each([
    ['the same candidate tree', target({ identity: 'sha256:other', candidateTree: 'tree-a' })],
    ['the same identity', target({ identity: 'sha256:a' })],
  ])('refuses an escalated recovery that keeps %s', (_label, same) => {
    expect(judgeRecovery(state({ status: 'escalated' }), 'escalated', same)).toEqual({
      kind: 'refused',
      reason: 'recovery_scope_unchanged',
    });
  });

  it('lets an invalidated lineage be recovered over the very same target', () => {
    expect(judgeRecovery(state({ status: 'invalidated' }), 'invalidated', predecessorTarget)).toEqual({
      kind: 'eligible',
    });
  });
});

const baseInput = {
  predecessor: state({
    status: 'escalated',
    lenses: ['risk'],
    lensesReason: 'why',
    escalation: { item: 1, id: 'sink', reason: 'r' },
    agent: 'claude',
    tier: 'high',
  }),
  predecessorRevision: 'sha256:rev',
  successorLineage: 'succ',
  disposition: 'escalated' as const,
  target: moved,
  changedLines: 40,
  correctionBudget: 7,
  actor: 'maintainer',
  reason: 'target moved',
  authorizationSha256: 'f'.repeat(64),
  recoveredAt: '2026-12-23T00:00:00.000Z',
};

describe('buildSuccessorRequest', () => {
  const input = baseInput;

  it('opens a fresh reviewing lineage on the new target that inherits the frozen review context', () => {
    expect(buildSuccessorRequest(input)).toMatchObject({
      lineage: 'succ',
      status: 'reviewing',
      worktree: input.predecessor.worktree,
      target: moved,
      tier: 'high',
      lenses: ['risk'],
      lensesReason: 'why',
      escalation: { item: 1, id: 'sink', reason: 'r' },
      agent: 'claude',
      consentChannel: 'relay',
      changedLines: 40,
    });
  });

  it('takes the correction budget from the caller, which derives it from the successor lines', () => {
    expect(buildSuccessorRequest(input).correctionBudget).toBe(7);
  });

  it('records who recovered which revision, under which disposition and authorization hash', () => {
    expect(buildSuccessorRequest(input).recovery).toEqual({
      predecessorLineage: input.predecessor.lineage,
      predecessorRevision: 'sha256:rev',
      disposition: 'escalated',
      reason: 'target moved',
      actor: 'maintainer',
      authorizationSha256: 'f'.repeat(64),
      recoveredAt: '2026-12-23T00:00:00.000Z',
    });
  });
});

describe('buildSuccessorRequest: inherited context', () => {
  const input = baseInput;

  it('carries no capture, acknowledgement token or invalidation reason from the predecessor', () => {
    const withRunData = {
      ...state({ status: 'invalidated' }),
      invalidationReason: 'old',
      acknowledgementToken: 'tok',
      capture: { phaseEpoch: 1 },
    };

    const request = buildSuccessorRequest({ ...input, predecessor: withRunData });

    expect(request).not.toHaveProperty('capture');
    expect(request).not.toHaveProperty('acknowledgementToken');
    expect(request).not.toHaveProperty('invalidationReason');
  });

  it('omits the optional frozen context the predecessor never had', () => {
    const request = buildSuccessorRequest({ ...input, predecessor: state({ status: 'escalated' }) });

    expect(request).not.toHaveProperty('escalation');
    expect(request).not.toHaveProperty('agent');
    expect(request).not.toHaveProperty('lensesReason');
  });

  it('inherits the frozen reviewer backend when the predecessor had one', () => {
    const reviewer = {
      baseUrl: 'https://api.example.com/v1',
      temperature: 0,
      roles: { lens: { model: 'a' }, refuter: { model: 'a' }, validator: { model: 'a' } },
    };

    expect(buildSuccessorRequest({ ...input, predecessor: state({ status: 'escalated', reviewer }) }).reviewer).toEqual(
      reviewer,
    );
  });
});
