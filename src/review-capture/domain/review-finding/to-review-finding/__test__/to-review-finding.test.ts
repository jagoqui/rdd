import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { toReviewFinding } from '#review-capture/domain/review-finding/to-review-finding/to-review-finding.ts';

const lensFinding = (overrides: Partial<LensFinding> = {}): LensFinding => ({
  id: 'R3-001',
  severity: 'BLOCKER',
  location: { path: 'internal/a.go', startLine: 7, endLine: 9 },
  claim: 'the retry error is lost',
  proofRefs: ['diff: internal/a.go:7'],
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced',
  ...overrides,
});

describe('toReviewFinding', () => {
  it('maps the wire finding to the review finding with the start line', () => {
    expect(toReviewFinding(lensFinding())).toEqual({
      id: 'R3-001',
      severity: 'blocker',
      location: { path: 'internal/a.go', line: 7 },
      claim: 'the retry error is lost',
      evidenceClass: 'deterministic',
      causalDisposition: 'introduced',
    });
  });

  it.each([
    ['BLOCKER', 'blocker'],
    ['CRITICAL', 'critical'],
    ['WARNING', 'major'],
    ['SUGGESTION', 'minor'],
  ] as const)('maps the wire severity %s to %s', (wire, severity) => {
    expect(toReviewFinding(lensFinding({ severity: wire })).severity).toBe(severity);
  });

  it('leaves out the classification a finding does not carry', () => {
    const { evidenceClass: _e, causalDisposition: _c, ...bare } = lensFinding({ severity: 'WARNING' });

    expect(toReviewFinding(bare)).toEqual({
      id: 'R3-001',
      severity: 'major',
      location: { path: 'internal/a.go', line: 7 },
      claim: 'the retry error is lost',
    });
  });
});
