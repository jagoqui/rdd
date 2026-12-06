import { decideReviewDue } from '#assessment/domain/assessment/decide-review-due/decide-review-due.ts';

describe('decideReviewDue', () => {
  it('reports already_reviewed first, whatever the risk', () => {
    for (const risk of ['passive', 'medium', 'high'] as const) {
      expect(decideReviewDue(true, risk)).toEqual({ reviewDue: false, reviewDueReason: 'already_reviewed' });
    }
  });

  it('is due only for high risk', () => {
    expect(decideReviewDue(false, 'high')).toEqual({ reviewDue: true, reviewDueReason: 'high_risk' });
  });

  it('never reviews medium automatically and reports it as under_budget', () => {
    expect(decideReviewDue(false, 'medium')).toEqual({ reviewDue: false, reviewDueReason: 'under_budget' });
  });

  it('never reviews passive content', () => {
    expect(decideReviewDue(false, 'passive')).toEqual({ reviewDue: false, reviewDueReason: 'passive' });
  });
});
