import { createHash } from 'node:crypto';

import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { computeCapturePhaseRevision } from '#review-state/domain/review-state/compute-capture-phase-revision/compute-capture-phase-revision.ts';
import { createReviewCapture, createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/canonical-json/canonical-json.ts');

describe('computeCapturePhaseRevision', () => {
  beforeEach(() => {
    vi.mocked(canonicalJson).mockImplementation((value) => JSON.stringify(value));
  });

  it('hashes its own domain, a NUL and the lineage, the target identity, the status and the epoch', () => {
    const state = createReviewState({ capture: createReviewCapture({ phaseEpoch: 3 }) });

    const expectedJson = JSON.stringify({
      lineage: state.lineage,
      targetIdentity: state.target.identity,
      status: state.status,
      phaseEpoch: 3,
    });
    const expected = createHash('sha256').update(`rdd.review-capture-phase/v1\0${expectedJson}`).digest('hex');

    expect(computeCapturePhaseRevision(state)).toBe(`sha256:${expected}`);
    expect(canonicalJson).toHaveBeenCalledWith({
      lineage: state.lineage,
      targetIdentity: state.target.identity,
      status: state.status,
      phaseEpoch: 3,
    });
  });

  it('counts a record without a capture field as epoch zero', () => {
    expect(computeCapturePhaseRevision(createReviewState())).toBe(
      computeCapturePhaseRevision(createReviewState({ capture: createReviewCapture() })),
    );
  });

  it('is stable while results are admitted inside one phase', () => {
    const role = {
      role: 'lens' as const,
      lens: 'risk' as const,
      order: 0,
      subjectHash: 's',
      artifactDigest: 'a',
      resultHash: 'r',
      value: {},
    };
    const before = createReviewState({ capture: createReviewCapture() });
    const after = createReviewState({
      capture: createReviewCapture({ admittedRoles: [role], fixFindingIds: ['f'], validatorAttempts: ['h'] }),
    });

    expect(computeCapturePhaseRevision(after)).toBe(computeCapturePhaseRevision(before));
  });

  it.each([
    ['the epoch advances', createReviewState({ capture: createReviewCapture({ phaseEpoch: 1 }) })],
    ['the status changes', createReviewState({ status: 'correction_required' })],
    ['the lineage differs', createReviewState({ lineage: 'review-other' })],
    [
      'the target identity differs',
      createReviewState({ target: { ...createReviewState().target, identity: 'sha256:other' } }),
    ],
  ])('changes when %s', (_label, other) => {
    expect(computeCapturePhaseRevision(other)).not.toBe(computeCapturePhaseRevision(createReviewState()));
  });
});
