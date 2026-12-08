import { ReviewStateCorrupt } from '#review-state/domain/review-state-corrupt/review-state-corrupt.error.ts';

describe('ReviewStateCorrupt', () => {
  it('is a typed error with a stable code and a message naming the lineage', () => {
    const error = new ReviewStateCorrupt('review-x');

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('review_state_corrupt');
    expect(error.name).toBe('ReviewStateCorrupt');
    expect(error.message).toBe('review state record for lineage review-x is unreadable');
  });
});
