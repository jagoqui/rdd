import { classifyFinding } from '#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts';
import type { FindingOutcome } from '#review-capture/domain/finding-outcome/finding-outcome.model.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

vi.mock('#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts');

const finding = (id: string): ReviewFinding => ({
  id,
  severity: 'blocker',
  location: { path: 'a.go' },
  claim: 'c',
});

describe('selectRefuterClaims', () => {
  it('keeps the findings that corroborate or need refutation without a refuter outcome', () => {
    const outcomes = new Map<string, FindingOutcome>([
      ['R3-001', 'corroborated'],
      ['R3-002', 'needs_refutation'],
      ['R3-003', 'info'],
      ['R3-004', 'inconclusive'],
      ['R3-005', 'follow_up'],
    ]);
    vi.mocked(classifyFinding).mockImplementation(({ id }) => outcomes.get(id) ?? 'info');

    const selected = selectRefuterClaims(['R3-001', 'R3-002', 'R3-003', 'R3-004', 'R3-005'].map(finding));

    expect(selected.map(({ id }) => id)).toEqual(['R3-001', 'R3-002']);
    expect(classifyFinding).toHaveBeenCalledTimes(5);
  });

  it('classifies each finding without a refuter outcome', () => {
    vi.mocked(classifyFinding).mockReturnValue('corroborated');
    const only = finding('R3-001');

    selectRefuterClaims([only]);

    expect(classifyFinding).toHaveBeenCalledWith(only);
  });

  it('orders the batch by finding id whatever the lens order was', () => {
    vi.mocked(classifyFinding).mockReturnValue('needs_refutation');

    expect(selectRefuterClaims(['R4-001', 'R1-002', 'R1-001', 'R3-001'].map(finding)).map(({ id }) => id)).toEqual([
      'R1-001',
      'R1-002',
      'R3-001',
      'R4-001',
    ]);
  });

  it('selects nothing from no findings', () => {
    expect(selectRefuterClaims([])).toEqual([]);
  });
});
