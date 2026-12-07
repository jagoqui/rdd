import { classifyFinding } from '#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import { reduceLensPhase } from '#review-capture/domain/reduction/reduce-lens-phase/reduce-lens-phase.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

vi.mock('#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts');
vi.mock('#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts');

const finding = (id: string): ReviewFinding => ({ id, severity: 'blocker', location: { path: 'a.ts' }, claim: 'c' });
const verdict = (findingId: string, outcome: 'corroborated' | 'refuted' | 'inconclusive') => ({
  findingId,
  outcome,
  proofRefs: [],
});

describe('reduceLensPhase', () => {
  beforeEach(() => {
    vi.mocked(classifyFinding).mockReturnValue('info');
    vi.mocked(selectRefuterClaims).mockReturnValue([]);
  });

  it('approves a review with no severe candidate finding', () => {
    expect(reduceLensPhase({ findings: [finding('a')] })).toEqual({ kind: 'approved' });
  });

  it('escalates at once when any finding is inconclusive, before asking the refuter', () => {
    vi.mocked(classifyFinding).mockImplementation(({ id }) => (id === 'bad' ? 'inconclusive' : 'needs_refutation'));
    vi.mocked(selectRefuterClaims).mockReturnValue([finding('a')]);

    expect(reduceLensPhase({ findings: [finding('a'), finding('bad')] })).toEqual({
      kind: 'escalated',
      reason: 'inconclusive_finding',
    });
  });

  it('asks for one refuter batch when claims exist and no verdict was admitted yet', () => {
    const claims = [finding('a'), finding('b')];
    vi.mocked(selectRefuterClaims).mockReturnValue(claims);

    expect(reduceLensPhase({ findings: claims })).toEqual({ kind: 'refuter_required', claims });
  });

  it('puts corroborated and inconclusive verdicts in the fix set and drops refuted ones', () => {
    const claims = [finding('a'), finding('b'), finding('c')];
    vi.mocked(selectRefuterClaims).mockReturnValue(claims);

    expect(
      reduceLensPhase({
        findings: claims,
        verdicts: [verdict('a', 'corroborated'), verdict('b', 'refuted'), verdict('c', 'inconclusive')],
      }),
    ).toEqual({ kind: 'correction_required', fixFindingIds: ['a', 'c'] });
  });

  it('treats a claim without a verdict as still to correct', () => {
    vi.mocked(selectRefuterClaims).mockReturnValue([finding('a')]);

    expect(reduceLensPhase({ findings: [finding('a')], verdicts: [] })).toEqual({
      kind: 'correction_required',
      fixFindingIds: ['a'],
    });
  });

  it('approves when the refuter refutes every claim', () => {
    vi.mocked(selectRefuterClaims).mockReturnValue([finding('a')]);

    expect(reduceLensPhase({ findings: [finding('a')], verdicts: [verdict('a', 'refuted')] })).toEqual({
      kind: 'approved',
    });
  });
});
