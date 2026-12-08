import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';
import { sameFrozenReviewer } from '#review-state/domain/review-state/same-frozen-reviewer/same-frozen-reviewer.ts';

vi.mock('#review-state/domain/review-state/canonical-json/canonical-json.ts');

const reviewer = {
  baseUrl: 'https://api.example.com/v1',
  temperature: 0,
  roles: { lens: { model: 'a' }, refuter: { model: 'a' }, validator: { model: 'a' } },
};

describe('sameFrozenReviewer', () => {
  beforeEach(() => {
    vi.mocked(canonicalJson).mockImplementation((value) => JSON.stringify(value));
  });

  it('is true when both states carry the same frozen backend', () => {
    expect(sameFrozenReviewer(createReviewState({ reviewer }), createReviewState({ reviewer }))).toBe(true);
  });

  it('is true when neither state carries one', () => {
    expect(sameFrozenReviewer(createReviewState(), createReviewState())).toBe(true);
  });

  it('is false when the frozen backend changed', () => {
    const other = { ...reviewer, baseUrl: 'https://other.example/v1' };

    expect(sameFrozenReviewer(createReviewState({ reviewer }), createReviewState({ reviewer: other }))).toBe(false);
  });

  it('is false when the frozen backend was dropped or added', () => {
    expect(sameFrozenReviewer(createReviewState({ reviewer }), createReviewState())).toBe(false);
    expect(sameFrozenReviewer(createReviewState(), createReviewState({ reviewer }))).toBe(false);
  });

  it('compares the canonical form, so key order does not matter', () => {
    sameFrozenReviewer(createReviewState({ reviewer }), createReviewState({ reviewer }));

    expect(canonicalJson).toHaveBeenCalledWith(reviewer);
  });
});
