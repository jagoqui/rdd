import { createHash } from 'node:crypto';

import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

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
