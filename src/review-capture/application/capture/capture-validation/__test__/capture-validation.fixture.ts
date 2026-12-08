import type { ValidationStep } from '#review-capture/application/capture/capture-validation/capture-validation.model.ts';
import { commitValidation } from '#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts';
import { prepareValidatorPrompt } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts';
import type { SettledCorrection } from '#review-capture/application/correction/correction.model.ts';
import { settleCorrection } from '#review-capture/application/correction/settle-correction/settle-correction.ts';
import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import {
  createCandidateContext,
  createManifestEntry,
  createTarget,
} from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';
import { createValidatorRequest } from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';

export const reviewer = {
  baseUrl: 'https://llm.example/v1',
  temperature: 0,
  roles: { lens: { model: 'm' }, refuter: { model: 'm' }, validator: { model: 'v' } },
};
export const unplanned = {
  phaseEpoch: 2,
  admittedRoles: [],
  fixFindingIds: ['R3-001'],
  validatorAttempts: [],
  unachievable: [],
};
export const planned = { ...unplanned, correction: { proposedLines: 3 } };
export const waiting = { status: 'correction_required' as const, phaseRevision: 'sha256:phase', correctionBudget: 4 };
export const record = createCaptureRecord({ ...waiting, reviewer, capture: planned });
export const request = { lineage: record.lineage, phaseRevision: 'sha256:phase', requestHash: 'sha256:validation' };
export const fixTarget = createTarget({ kind: 'fix-diff', identity: 'sha256:fix' });
export const withinBudget: Extract<SettledCorrection, { kind: 'settled' }> = {
  kind: 'settled',
  nextStatus: 'validating',
  evaluation: { outcome: 'within_budget', actualLines: 2 },
  actualLines: 2,
  fixTarget,
  changedPaths: ['src/a.ts'],
  fixDeltaHash: 'sha256:delta',
};
export const correction = { proposedLines: 3, snapshot: 'sha256:fix', actualLines: 2, fixDeltaHash: 'sha256:delta' };
export const role: AdmittedRoleValue = {
  role: 'validator',
  order: 0,
  subjectHash: 'sha256:validation',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};
export const verdict = {
  originalCriteria: { passed: true, evidence: ['e'], regressions: [], inspection: { unavailable: false } },
  correctionRegression: { passed: true, evidence: ['e'], regressions: [], inspection: { unavailable: false } },
  followUps: [],
};
export const committedRecord = createCaptureRecord({ status: 'approved' });
export const originalContext = createCandidateContext({
  manifest: [createManifestEntry({ path: 'src/a.ts' }), createManifestEntry({ path: 'src/b.ts' })],
});
export const limits = { promptBudgetBytes: 100, diffCapBytes: 200 };
export const ports = {
  store: { read: vi.fn(), replace: vi.fn() },
  runner: { run: vi.fn() },
  contexts: { read: vi.fn() },
  changedLines: { read: vi.fn() },
  tokens: { next: vi.fn(() => 'TOKEN') },
  schemas: { lens: 'L', refuter: 'R', validator: 'V' },
  limits,
  freezer: { freeze: vi.fn() },
};

export const primeHappyPath = (): void => {
  vi.mocked(planRequestHash).mockReturnValue(request.requestHash);
  ports.store.read.mockResolvedValue(record);
  ports.contexts.read.mockResolvedValue({ kind: 'ready', context: originalContext });
  ports.runner.run.mockResolvedValue({ kind: 'completed', content: 'RAW' });
  vi.mocked(settleCorrection).mockResolvedValue(withinBudget);
  vi.mocked(prepareValidatorPrompt).mockResolvedValue({
    kind: 'ready',
    prompt: 'PROMPT',
    request: createValidatorRequest(),
  });
  vi.mocked(admitValidatorResult).mockReturnValue({ kind: 'verdict', outcome: 'passed', verdict, role });
  vi.mocked(commitValidation).mockResolvedValue({ kind: 'committed', record: committedRecord });
};

export const stepOf = (): ValidationStep => {
  const [, , step] = vi.mocked(commitValidation).mock.calls[0] ?? [];
  if (step === undefined) {
    throw new Error('commitValidation was not called');
  }
  return step;
};
