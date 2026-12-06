import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { createRecord } from '#review-state/domain/review-state/create-record/create-record.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/compute-revision/compute-revision.ts');

describe('createRecord', () => {
  it('wraps the state with the record schema and its computed revision', () => {
    const state = createReviewState();
    vi.mocked(computeRevision).mockReturnValue('sha256:rev');

    expect(createRecord(state)).toEqual({ schema: 'rdd.review-state-record/v2', revision: 'sha256:rev', state });
    expect(computeRevision).toHaveBeenCalledWith(state);
  });
});
