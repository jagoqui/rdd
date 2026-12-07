import { createHash } from 'node:crypto';

import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { createReviewCapture, createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/canonical-json/canonical-json.ts');

describe('computeRevision', () => {
  it('hashes the domain, a NUL and the canonical state', () => {
    const state = createReviewState();
    vi.mocked(canonicalJson).mockReturnValue('{"canonical":true}');

    const expected = createHash('sha256').update('rdd.review-state/v2\0{"canonical":true}').digest('hex');

    expect(computeRevision(state)).toBe(`sha256:${expected}`);
    expect(canonicalJson).toHaveBeenCalledWith(state);
  });
});

describe('computeRevision over the real canonical JSON', () => {
  beforeEach(async () => {
    const { canonicalJson: real } = await vi.importActual<
      typeof import('#review-state/domain/review-state/canonical-json/canonical-json.ts')
    >('#review-state/domain/review-state/canonical-json/canonical-json.ts');
    vi.mocked(canonicalJson).mockImplementation(real);
  });

  it('keeps the exact hash of a record written before the capture field existed', () => {
    const state = createReviewState();
    const { target } = state;
    const legacy = `{"changedLines":40,"consentChannel":"relay","correctionBudget":2,"createdAt":"2026-12-06T10:00:00.000Z","lenses":["risk","reliability"],"lineage":"review-0123456789abcdef","schema":"rdd.review-state/v2","status":"reviewing","target":{"baseTree":"${target.baseTree}","candidateTree":"${target.candidateTree}","identity":"${target.identity}","kind":"current-changes","pathsDigest":"${target.pathsDigest}"},"tier":"medium","worktree":"/repo"}`;
    const expected = createHash('sha256').update(`rdd.review-state/v2\0${legacy}`).digest('hex');

    expect(computeRevision(state)).toBe(`sha256:${expected}`);
  });

  it('includes the capture progress in the revision', () => {
    const withCapture = createReviewState({ capture: createReviewCapture({ fixFindingIds: ['f1'] }) });

    expect(computeRevision(withCapture)).not.toBe(computeRevision(createReviewState()));
  });
});
