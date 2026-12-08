import { readAdmittedVerdicts } from '#review-capture/domain/refuter/read-admitted-verdicts/read-admitted-verdicts.ts';

describe('readAdmittedVerdicts', () => {
  it('reads the verdicts stored by the refuter admission', () => {
    expect(
      readAdmittedVerdicts({
        requestHash: 'h',
        results: [
          { findingId: 'R1-001', outcome: 'corroborated', proofRefs: ['diff: a.ts:1', 7] },
          { findingId: 'R1-002', outcome: 'refuted', proofRefs: [] },
        ],
      }),
    ).toEqual([
      { findingId: 'R1-001', outcome: 'corroborated', proofRefs: ['diff: a.ts:1'] },
      { findingId: 'R1-002', outcome: 'refuted', proofRefs: [] },
    ]);
  });

  it.each([
    ['no results', {}],
    ['results that are not a list', { results: 'x' }],
    ['a verdict that is not an object', { results: ['x'] }],
    ['a verdict without a finding id', { results: [{ outcome: 'refuted', proofRefs: [] }] }],
    ['an unknown outcome', { results: [{ findingId: 'a', outcome: 'maybe', proofRefs: [] }] }],
    ['proof refs that are not a list', { results: [{ findingId: 'a', outcome: 'refuted', proofRefs: 'p' }] }],
  ])('refuses %s', (_name, value) => {
    expect(readAdmittedVerdicts(value)).toBeUndefined();
  });
});
