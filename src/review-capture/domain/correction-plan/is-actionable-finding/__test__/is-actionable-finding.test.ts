import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { isActionableFinding } from '#review-capture/domain/correction-plan/is-actionable-finding/is-actionable-finding.ts';

describe('isActionableFinding', () => {
  it.each(['introduced', 'behavior-activated', 'worsened'] as const)('accepts a %s finding', (causalDisposition) => {
    expect(isActionableFinding(createFixFinding({ causalDisposition }))).toBe(true);
  });

  it.each(['pre-existing', 'base-only', 'unknown'] as const)('refuses a %s finding', (causalDisposition) => {
    expect(isActionableFinding(createFixFinding({ causalDisposition }))).toBe(false);
  });

  it.each([
    ['a blank id', { id: ' ' }],
    ['a blank claim', { claim: '' }],
    ['a blank path', { location: { path: '' } }],
    ['no proof refs', { proofRefs: [] }],
    ['a placeholder proof ref', { proofRefs: ['ok', 'n/a'] }],
    ['placeholder evidence', { evidence: 'TODO' }],
    ['an unknown evidence class', { evidenceClass: 'guess' }],
  ])('refuses a finding with %s', (_name, overrides) => {
    expect(isActionableFinding(createFixFinding(overrides))).toBe(false);
  });

  it('accepts a finding located by path alone', () => {
    expect(isActionableFinding(createFixFinding({ location: { path: 'src/a.ts' } }))).toBe(true);
  });
});
