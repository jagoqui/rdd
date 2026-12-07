import { isPristine } from '#review-invalidate/domain/is-pristine/is-pristine.ts';

const empty = { phaseEpoch: 0, admittedRoles: [], fixFindingIds: [], validatorAttempts: [], unachievable: [] };
const state = (overrides = {}) => ({ lineage: 'review-a', status: 'reviewing', ...overrides });

describe('isPristine', () => {
  it('accepts a reviewing record without capture or with an untouched one', () => {
    expect(isPristine(state())).toBe(true);
    expect(isPristine(state({ capture: empty }))).toBe(true);
  });

  it.each([
    ['a later phase', { phaseEpoch: 1 }],
    ['an admitted role', { admittedRoles: [{}] }],
    ['fix findings', { fixFindingIds: ['f1'] }],
    ['a correction', { correction: {} }],
    ['a validator attempt', { validatorAttempts: ['a'] }],
    ['an unachievable slot', { unachievable: [{}] }],
  ])('refuses %s', (_name, change) => {
    expect(isPristine(state({ capture: { ...empty, ...change } }))).toBe(false);
  });

  it.each(['correction_required', 'validating', 'escalated', 'approved', 'invalidated'])('refuses %s', (status) => {
    expect(isPristine(state({ status }))).toBe(false);
  });
});
