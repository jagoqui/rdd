import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type { RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { LensFinding, LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';

vi.mock('#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts');

const lensFinding = (id: string, overrides: Partial<LensFinding> = {}): LensFinding => ({
  id,
  severity: 'BLOCKER',
  location: { path: 'src/a.ts', startLine: 12, endLine: 14 },
  claim: 'the value is stale',
  proofRefs: ['src/a.ts:12 reads the stale value', 'src/a.ts:13 never refreshes it'],
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced',
  ...overrides,
});
const bareFinding: LensFinding = {
  id: 'R3-001',
  severity: 'BLOCKER',
  location: { path: 'src/a.ts', startLine: 12, endLine: 14 },
  claim: 'c',
  proofRefs: ['p'],
};
const result = (
  findings: ReadonlyArray<LensFinding>,
  status: 'completed' | 'incomplete' = 'completed',
): LensResult => ({
  inspection: { status, paths: [] },
  findings,
  evidence: ['e'],
});
const role = (overrides: Partial<AdmittedRoleValue> = {}): AdmittedRoleValue => ({
  role: 'lens',
  lens: 'reliability',
  order: 0,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
  ...overrides,
});
const unboundRole = (kind: 'lens' | 'refuter'): AdmittedRoleValue => ({
  role: kind,
  order: 0,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
});
const captureOf = (
  fixFindingIds: ReadonlyArray<string>,
  ...admittedRoles: ReadonlyArray<AdmittedRoleValue>
): RecordCapture => ({
  phaseEpoch: 1,
  admittedRoles,
  fixFindingIds,
  validatorAttempts: [],
  unachievable: [],
});
const parsed = (value: LensResult) => ({ kind: 'parsed' as const, value });

describe('readFixFindings', () => {
  it('rebuilds every fix finding with its lens, proof and causal evidence', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([lensFinding('R3-001'), lensFinding('R3-002')])));
    const value = { inspection: {} };

    expect(readFixFindings(captureOf(['R3-001'], role({ value })))).toEqual([
      {
        id: 'R3-001',
        lens: 'reliability',
        severity: 'blocker',
        location: { path: 'src/a.ts', line: 12 },
        claim: 'the value is stale',
        proofRefs: ['src/a.ts:12 reads the stale value', 'src/a.ts:13 never refreshes it'],
        evidence: 'src/a.ts:12 reads the stale value\nsrc/a.ts:13 never refreshes it',
        evidenceClass: 'deterministic',
        causalDisposition: 'introduced',
      },
    ]);
    expect(parseLensResult).toHaveBeenCalledWith(value, 'reliability');
  });

  it('collects the fix findings of several lenses in fix id order', () => {
    vi.mocked(parseLensResult)
      .mockReturnValueOnce(parsed(result([lensFinding('R1-001')])))
      .mockReturnValueOnce(parsed(result([lensFinding('R3-001', { severity: 'CRITICAL' })])));

    const findings = readFixFindings(
      captureOf(['R3-001', 'R1-001'], role({ lens: 'risk' }), role({ lens: 'reliability', order: 1 })),
    );

    expect(findings?.map(({ id, lens, severity }) => [id, lens, severity])).toEqual([
      ['R3-001', 'reliability', 'critical'],
      ['R1-001', 'risk', 'blocker'],
    ]);
  });

  it('ignores admitted roles that are not lens results', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([lensFinding('R3-001')])));

    const findings = readFixFindings(captureOf(['R3-001'], unboundRole('refuter'), unboundRole('lens'), role()));

    expect(findings?.map(({ id }) => id)).toEqual(['R3-001']);
    expect(parseLensResult).toHaveBeenCalledTimes(1);
  });
});

describe('readFixFindings on an unreadable record', () => {
  it('reads nothing when an admitted lens value no longer parses', () => {
    vi.mocked(parseLensResult).mockReturnValue({ kind: 'rejected', reason: 'malformed' });

    expect(readFixFindings(captureOf(['R3-001'], role()))).toBeUndefined();
  });

  it('reads nothing when an admitted lens inspection was not completed', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([], 'incomplete')));

    expect(readFixFindings(captureOf(['R3-001'], role()))).toBeUndefined();
  });

  it('reads nothing when a fix finding id is not in any admitted result', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([lensFinding('R3-001')])));

    expect(readFixFindings(captureOf(['R3-009'], role()))).toBeUndefined();
  });

  it('reads nothing when a fix finding has no evidence class', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([{ ...bareFinding, causalDisposition: 'introduced' }])));

    expect(readFixFindings(captureOf(['R3-001'], role()))).toBeUndefined();
  });

  it('reads nothing when a fix finding has no causal disposition', () => {
    vi.mocked(parseLensResult).mockReturnValue(parsed(result([{ ...bareFinding, evidenceClass: 'deterministic' }])));

    expect(readFixFindings(captureOf(['R3-001'], role()))).toBeUndefined();
  });
});
