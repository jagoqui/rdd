import { legalTransition } from '#review-state/domain/review-state/legal-transition/legal-transition.ts';
import { REVIEW_STATUSES } from '#review-state/domain/review-state/review-state.constants.ts';

const ALLOWED: ReadonlyArray<readonly [string, ReadonlyArray<string>]> = [
  ['reviewing', ['reviewing', 'correction_required', 'escalated', 'approved', 'invalidated']],
  ['correction_required', ['correction_required', 'validating', 'escalated', 'approved', 'invalidated']],
  ['validating', ['validating', 'approved', 'escalated', 'invalidated']],
  ['escalated', ['escalated', 'invalidated']],
  ['approved', ['approved', 'invalidated']],
  ['invalidated', ['invalidated']],
];

describe('legalTransition', () => {
  it.each(REVIEW_STATUSES.flatMap((from) => REVIEW_STATUSES.map((to) => [from, to] as const)))(
    'answers %s -> %s as the machine allows',
    (from, to) => {
      const allowed = ALLOWED.find(([source]) => source === from)?.[1] ?? [];

      expect(legalTransition(from, to)).toBe(allowed.includes(to));
    },
  );

  it('closes a validated correction straight to approved, without persisting the transient validating state', () => {
    expect(legalTransition('correction_required', 'approved')).toBe(true);
  });

  it('never reopens a closed review', () => {
    expect(legalTransition('approved', 'reviewing')).toBe(false);
    expect(legalTransition('invalidated', 'reviewing')).toBe(false);
    expect(legalTransition('escalated', 'approved')).toBe(false);
  });
});
