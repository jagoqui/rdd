import { isPassiveCandidateStat } from '#assessment/application/assess-candidate/is-passive-candidate-stat/is-passive-candidate-stat.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

const statOf = (options: Parameters<typeof createCandidateChange>[0]) => createCandidateChange(options).stat;

describe('isPassiveCandidateStat', () => {
  it('accepts a regular markdown change and a binary image', () => {
    expect(isPassiveCandidateStat(statOf({ path: 'docs/a.md', newText: '# a\n' }))).toBe(true);
    expect(isPassiveCandidateStat(statOf({ path: 'logo.png', newText: 'x', binary: true }))).toBe(true);
  });

  it('rejects source, a binary non-image, a mode-only change and an executable mode', () => {
    expect(isPassiveCandidateStat(statOf({ path: 'a.ts', newText: 'x\n' }))).toBe(false);
    expect(isPassiveCandidateStat(statOf({ path: 'a.md', newText: 'x', binary: true }))).toBe(false);
    expect(isPassiveCandidateStat(statOf({ path: 'a.md', oldText: 'x\n', newText: 'x\n', modeOnly: true }))).toBe(
      false,
    );
    expect(isPassiveCandidateStat(statOf({ path: 'a.md', newText: 'x\n', newMode: 0o100755 }))).toBe(false);
  });
});
