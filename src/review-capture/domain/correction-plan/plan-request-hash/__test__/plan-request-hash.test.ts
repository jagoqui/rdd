import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { buildCorrectionPlanRequest } from '#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';

vi.mock('#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts');
vi.mock('#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts');

const record = createCaptureRecord({ status: 'correction_required', correctionBudget: 4 });
const finding = {
  id: 'R3-001',
  lens: 'reliability' as const,
  severity: 'blocker' as const,
  location: { path: 'a.ts', line: 1 },
  claim: 'c',
  proofRefs: ['a.ts:1'],
  evidence: 'a.ts:1',
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced' as const,
};

describe('planRequestHash', () => {
  it('hashes the plan request built from the fix findings, the phase revision, the target and the budget', () => {
    vi.mocked(readFixFindings).mockReturnValue([finding]);
    vi.mocked(buildCorrectionPlanRequest).mockReturnValue({
      kind: 'built',
      request: {
        schema: 'rdd.review-correction-plan-request/v1',
        requestHash: 'sha256:plan',
        lineage: record.lineage,
        revision: record.phaseRevision,
        targetIdentity: record.target.identity,
        budget: 4,
        fixFindingIds: ['R3-001'],
        findings: [finding],
      },
    });

    expect(planRequestHash(record)).toBe('sha256:plan');
    expect(readFixFindings).toHaveBeenCalledWith(record.capture);
    expect(buildCorrectionPlanRequest).toHaveBeenCalledWith({
      lineage: record.lineage,
      revision: record.phaseRevision,
      target: record.target,
      budget: 4,
      findings: [finding],
    });
  });

  it('has no hash when the fix findings can no longer be read', () => {
    vi.mocked(readFixFindings).mockReturnValue(undefined);

    expect(planRequestHash(record)).toBeUndefined();
  });

  it('has no hash when the request cannot be built', () => {
    vi.mocked(readFixFindings).mockReturnValue([finding]);
    vi.mocked(buildCorrectionPlanRequest).mockReturnValue({ kind: 'rejected', reason: 'no_findings' });

    expect(planRequestHash(record)).toBeUndefined();
  });
});
