import { createDiffStat } from '#assessment/domain/risk-evidence/__test__/diff-stat.fixture.ts';
import { isEmptyContentStat } from '#assessment/domain/risk-evidence/is-empty-content-stat/is-empty-content-stat.ts';

describe('isEmptyContentStat', () => {
  it('flags a zero-byte file added or removed', () => {
    expect(isEmptyContentStat(createDiffStat({ additions: 0, deletions: 0 }))).toBe(true);
  });

  it.each([
    ['an added line', { additions: 1, deletions: 0 }],
    ['a deleted line', { additions: 0, deletions: 1 }],
    ['a binary file', { additions: 0, deletions: 0, binary: true }],
    ['a mode-only change', { additions: 0, deletions: 0, modeOnly: true }],
  ])('does not flag %s', (_name, overrides) => {
    expect(isEmptyContentStat(createDiffStat(overrides))).toBe(false);
  });
});
