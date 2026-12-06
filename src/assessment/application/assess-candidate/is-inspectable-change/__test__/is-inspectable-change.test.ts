import { isInspectableChange } from '#assessment/application/assess-candidate/is-inspectable-change/is-inspectable-change.ts';
import { createCandidateChange } from '#testing/mocks/candidate-change.mock.ts';

const statOf = (options: Parameters<typeof createCandidateChange>[0]) => createCandidateChange(options).stat;

describe('isInspectableChange', () => {
  it('accepts an authored text change', () => {
    expect(isInspectableChange(statOf({ path: 'a.ts', oldText: 'a\n', newText: 'b\n' }))).toBe(true);
  });

  it.each([
    ['binary', { binary: true }],
    ['mode-only', { modeOnly: true }],
    ['generated', { generated: true }],
  ])('rejects a %s entry', (_label, flag) => {
    expect(isInspectableChange(statOf({ path: 'a.ts', oldText: 'a\n', newText: 'b\n', ...flag }))).toBe(false);
  });

  it('rejects an entry that changes no line', () => {
    expect(isInspectableChange(statOf({ path: 'a.ts', newText: '' }))).toBe(false);
  });
});
