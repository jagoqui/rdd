import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { createReviewCapture, createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';
import { sameBinding } from '#review-state/domain/review-state/same-binding/same-binding.ts';

vi.mock('#review-state/domain/review-state/canonical-json/canonical-json.ts');

describe('sameBinding', () => {
  beforeEach(() => {
    vi.mocked(canonicalJson).mockImplementation((value) => JSON.stringify(value));
  });

  it('is true for equal immutable binding', () => {
    expect(sameBinding(createReviewState(), createReviewState())).toBe(true);
  });

  it('ignores the lifecycle fields status and acknowledgement token and the creation time', () => {
    const next = createReviewState({
      status: 'approved',
      acknowledgementToken: 'tok',
      invalidationReason: 'why',
      createdAt: '2027-01-01T00:00:00.000Z',
    });

    expect(sameBinding(createReviewState(), next)).toBe(true);
  });

  it('ignores the frozen reviewer backend, so a replay survives a configuration change', () => {
    const reviewer = {
      baseUrl: 'https://api.example.com/v1',
      temperature: 0,
      roles: { lens: { model: 'a' }, refuter: { model: 'a' }, validator: { model: 'a' } },
    };

    expect(sameBinding(createReviewState({ reviewer }), createReviewState())).toBe(true);
  });

  it('ignores the consent channel, so a replay survives a grant given by form after one given by relay', () => {
    expect(
      sameBinding(createReviewState({ consentChannel: 'elicitation' }), createReviewState({ consentChannel: 'relay' })),
    ).toBe(true);
  });

  it('ignores the capture progress, so a replay and a replace survive admitted results', () => {
    const progressed = createReviewState({ capture: createReviewCapture({ phaseEpoch: 4, fixFindingIds: ['f'] }) });

    expect(sameBinding(progressed, createReviewState())).toBe(true);
  });

  it('ignores the reopen audit, so a reopened lineage can be replaced', () => {
    const audit = {
      reason: 'wrong input',
      actor: 'maintainer',
      previousRevision: 'sha256:p',
      quarantineLenses: ['risk' as const],
      removed: [],
      reopenedAt: 'now',
    };

    expect(sameBinding(createReviewState({ resultReopens: [audit] }), createReviewState())).toBe(true);
  });

  it('strips the lifecycle fields before canonicalising', () => {
    sameBinding(createReviewState({ status: 'approved', acknowledgementToken: 'tok' }), createReviewState());

    for (const [argument] of vi.mocked(canonicalJson).mock.calls) {
      expect(argument).not.toHaveProperty('status');
      expect(argument).not.toHaveProperty('acknowledgementToken');
      expect(argument).not.toHaveProperty('createdAt');
      expect(argument).not.toHaveProperty('capture');
      expect(argument).not.toHaveProperty('resultReopens');
    }
  });

  it.each([
    ['lineage', { lineage: 'review-other' }],
    ['worktree', { worktree: '/other' }],
    ['tier', { tier: 'high' as const }],
    ['lenses', { lenses: ['risk' as const] }],
    ['budget', { correctionBudget: 3 }],
    ['target', { target: { ...createReviewState().target, identity: 'sha256:other' } }],
    ['agent', { agent: 'claude' }],
  ])('is false when the %s differs', (_label, overrides) => {
    expect(sameBinding(createReviewState(), createReviewState(overrides))).toBe(false);
  });
});

describe('sameBinding: recovery provenance', () => {
  beforeEach(() => {
    vi.mocked(canonicalJson).mockImplementation((value) => JSON.stringify(value));
  });

  it('binds the recovery provenance, so the same id with another authority is a different binding', () => {
    const recovery = {
      predecessorLineage: 'a'.repeat(64),
      predecessorRevision: 'sha256:p',
      disposition: 'invalidated' as const,
      reason: 'why',
      actor: 'maintainer',
      authorizationSha256: 'b'.repeat(64),
      recoveredAt: 'now',
    };

    expect(sameBinding(createReviewState({ recovery }), createReviewState({ recovery }))).toBe(true);
    expect(sameBinding(createReviewState({ recovery }), createReviewState())).toBe(false);
    expect(
      sameBinding(createReviewState({ recovery }), createReviewState({ recovery: { ...recovery, actor: 'other' } })),
    ).toBe(false);
  });
});
