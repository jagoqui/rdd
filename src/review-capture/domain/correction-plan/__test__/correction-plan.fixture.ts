import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';

export const createFixFinding = (overrides: Partial<FixFinding> = {}): FixFinding => ({
  id: 'R3-001',
  lens: 'reliability',
  severity: 'critical',
  location: { path: 'src/a.ts', line: 12 },
  claim: 'the value is stale',
  proofRefs: ['src/a.ts:12 reads the stale value'],
  evidence: 'src/a.ts:12 reproduces the failure',
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced',
  ...overrides,
});
