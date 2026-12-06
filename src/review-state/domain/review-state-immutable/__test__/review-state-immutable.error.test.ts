import { ReviewStateImmutable } from '#review-state/domain/review-state-immutable/review-state-immutable.error.ts';

describe('ReviewStateImmutable', () => {
  it('is a typed error with a stable code and a message naming the lineage', () => {
    const error = new ReviewStateImmutable('review-x');

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('review_state_immutable');
    expect(error.name).toBe('ReviewStateImmutable');
    expect(error.message).toBe('review state review-x changes an immutable field');
  });
});
