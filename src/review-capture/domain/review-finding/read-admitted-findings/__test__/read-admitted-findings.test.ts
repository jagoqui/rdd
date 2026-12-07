import type { LensFinding, LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';
import { toReviewFinding } from '#review-capture/domain/review-finding/to-review-finding/to-review-finding.ts';

vi.mock('#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts');
vi.mock('#review-capture/domain/review-finding/to-review-finding/to-review-finding.ts');

const lensFinding = (id: string): LensFinding => ({
  id,
  severity: 'BLOCKER',
  location: { path: 'a.go', startLine: 1, endLine: 1 },
  claim: 'c',
  proofRefs: ['p'],
});
const result = (status: LensResult['inspection']['status'], findings: ReadonlyArray<LensFinding>): LensResult => ({
  inspection: { status, paths: [] },
  findings,
  evidence: ['e'],
});

describe('readAdmittedFindings', () => {
  it('maps every parsed finding of the persisted value', () => {
    vi.mocked(parseLensResult).mockReturnValue({
      kind: 'parsed',
      value: result('completed', [lensFinding('R3-001'), lensFinding('R3-002')]),
    });
    vi.mocked(toReviewFinding).mockImplementation(({ id }) => ({
      id,
      severity: 'blocker',
      location: { path: 'a.go' },
      claim: 'c',
    }));
    const value = { inspection: {} };

    expect(readAdmittedFindings(value, 'reliability')?.map(({ id }) => id)).toEqual(['R3-001', 'R3-002']);
    expect(parseLensResult).toHaveBeenCalledWith(value, 'reliability');
  });

  it('reads nothing from a value that no longer parses', () => {
    vi.mocked(parseLensResult).mockReturnValue({ kind: 'rejected', reason: 'malformed' });

    expect(readAdmittedFindings({}, 'risk')).toBeUndefined();
  });

  it('reads nothing from a value whose inspection is not completed', () => {
    vi.mocked(parseLensResult).mockReturnValue({ kind: 'parsed', value: result('incomplete', []) });

    expect(readAdmittedFindings({}, 'risk')).toBeUndefined();
  });
});
