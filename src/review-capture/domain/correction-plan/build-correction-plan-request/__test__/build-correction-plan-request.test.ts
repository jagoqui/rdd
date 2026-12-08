import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { buildCorrectionPlanRequest } from '#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts';
import { isActionableFinding } from '#review-capture/domain/correction-plan/is-actionable-finding/is-actionable-finding.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');
vi.mock('#review-capture/domain/correction-plan/is-actionable-finding/is-actionable-finding.ts');

const target = {
  kind: 'current-changes',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: `sha256:${'c'.repeat(64)}`,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
} as const;
const base = { lineage: 'review-0123456789abcdef', revision: `sha256:${'e'.repeat(64)}`, target, budget: 12 };

describe('buildCorrectionPlanRequest', () => {
  beforeEach(() => {
    vi.mocked(hashRoleRequest).mockReturnValue('sha256:plan');
    vi.mocked(isActionableFinding).mockReturnValue(true);
  });

  it('binds the lineage, revision, target and frozen budget to the findings sorted by id and a domain-tagged hash', () => {
    const second = createFixFinding({ id: 'R3-002' });
    const first = createFixFinding({ id: 'R1-001' });
    const third = createFixFinding({ id: 'R4-003' });

    const result = buildCorrectionPlanRequest({ ...base, findings: [second, third, first] });

    const findings = [first, second, third];
    const expected = {
      schema: 'rdd.review-correction-plan-request/v1',
      lineage: base.lineage,
      revision: base.revision,
      targetIdentity: target.identity,
      budget: 12,
      fixFindingIds: ['R1-001', 'R3-002', 'R4-003'],
      findings,
    };
    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-correction-plan-request/v1', expected);
    expect(result).toEqual({ kind: 'built', request: { ...expected, requestHash: 'sha256:plan' } });
  });

  it.each([0, -1, 1.5, 201, Number.NaN])('refuses the budget %s', (budget) => {
    expect(buildCorrectionPlanRequest({ ...base, budget, findings: [createFixFinding()] })).toEqual({
      kind: 'rejected',
      reason: 'budget_invalid',
    });
  });

  it('accepts the largest frozen budget', () => {
    expect(buildCorrectionPlanRequest({ ...base, budget: 200, findings: [createFixFinding()] }).kind).toBe('built');
  });

  it('refuses a request with nothing to fix', () => {
    expect(buildCorrectionPlanRequest({ ...base, findings: [] })).toEqual({ kind: 'rejected', reason: 'no_findings' });
  });

  it('refuses two findings with the same id', () => {
    expect(buildCorrectionPlanRequest({ ...base, findings: [createFixFinding(), createFixFinding()] })).toEqual({
      kind: 'rejected',
      reason: 'duplicate_finding',
    });
  });

  it('refuses a finding that is not actionable', () => {
    vi.mocked(isActionableFinding).mockReturnValueOnce(true).mockReturnValueOnce(false);

    expect(
      buildCorrectionPlanRequest({
        ...base,
        findings: [createFixFinding({ id: 'R1-001' }), createFixFinding({ id: 'R1-002' })],
      }),
    ).toEqual({ kind: 'rejected', reason: 'non_actionable_finding' });
  });
});
