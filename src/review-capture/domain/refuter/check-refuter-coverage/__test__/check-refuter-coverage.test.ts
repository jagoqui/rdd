import { checkRefuterCoverage } from '#review-capture/domain/refuter/check-refuter-coverage/check-refuter-coverage.ts';

const verdict = (findingId: string) => ({ findingId, outcome: 'refuted', proofRefs: ['a:1'] }) as const;

describe('checkRefuterCoverage', () => {
  it('accepts exactly one verdict per expected finding in any order', () => {
    expect(checkRefuterCoverage([verdict('R2'), verdict('R1')], ['R1', 'R2'])).toBeUndefined();
  });

  it('refuses a verdict for a finding that was not issued', () => {
    expect(checkRefuterCoverage([verdict('R1'), verdict('R9')], ['R1'])).toMatchObject({
      kind: 'rejected',
      reason: 'out_of_scope',
      detail: expect.stringContaining('R9'),
    });
  });

  it('refuses a repeated finding', () => {
    expect(checkRefuterCoverage([verdict('R1'), verdict('R1')], ['R1', 'R2'])).toMatchObject({
      kind: 'rejected',
      reason: 'coverage',
      detail: expect.stringContaining('R1'),
    });
  });

  it('refuses a missing finding', () => {
    expect(checkRefuterCoverage([verdict('R1')], ['R1', 'R2'])).toMatchObject({
      kind: 'rejected',
      reason: 'coverage',
      detail: expect.stringContaining('R2'),
    });
  });

  it('refuses an empty answer for a non-empty batch', () => {
    expect(checkRefuterCoverage([], ['R1'])).toMatchObject({ kind: 'rejected', reason: 'coverage' });
  });
});
