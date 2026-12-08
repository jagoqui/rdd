import { ReviewStateTransitionIllegal } from '#review-state/domain/review-state-transition-illegal/review-state-transition-illegal.error.ts';

describe('ReviewStateTransitionIllegal', () => {
  it('is a typed error with a stable code and a message naming the lineage and both statuses', () => {
    const error = new ReviewStateTransitionIllegal('review-x', 'approved', 'reviewing');

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('review_state_transition_illegal');
    expect(error.name).toBe('ReviewStateTransitionIllegal');
    expect(error.message).toBe('review state review-x cannot move from approved to reviewing');
  });
});
