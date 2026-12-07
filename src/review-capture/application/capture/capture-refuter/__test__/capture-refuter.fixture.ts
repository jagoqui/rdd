import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareRefuterPrompt } from '#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts';
import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import { createRefuterRequest } from '#review-capture/domain/refuter/__test__/refuter.fixture.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import { buildRefuterRequest } from '#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

export const reviewer = {
  baseUrl: 'https://llm.example/v1',
  temperature: 0,
  roles: { lens: { model: 'm' }, refuter: { model: 'm' }, validator: { model: 'm' } },
};
export const request = { lineage: 'review-0123456789abcdef', phaseRevision: 'sha256:phase' };
export const lensRole = (lens: 'risk' | 'reliability'): AdmittedRoleValue => ({
  role: 'lens',
  lens,
  order: 0,
  subjectHash: `sha256:${lens}`,
  artifactDigest: 'a',
  resultHash: 'r',
  value: { lens },
});
export const refuterRole: AdmittedRoleValue = {
  role: 'refuter',
  order: 0,
  subjectHash: 'sha256:request',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};
export const finding: ReviewFinding = {
  id: 'R1-001',
  severity: 'blocker',
  location: { path: 'src/a.ts', line: 3 },
  claim: 'the value is stale',
};
export const refuterRequest = createRefuterRequest();

export const ports = {
  store: { read: vi.fn(), replace: vi.fn() },
  runner: { run: vi.fn() },
  contexts: { read: vi.fn() },
  changedLines: { read: vi.fn() },
  tokens: { next: vi.fn(() => 'TOKEN') },
  schemas: { lens: 'L', refuter: 'R', validator: 'V' },
  limits: { promptBudgetBytes: 10, diffCapBytes: 20 },
};

export const reviewingRecord = (overrides = {}) =>
  createCaptureRecord({
    reviewer,
    capture: {
      phaseEpoch: 0,
      admittedRoles: [lensRole('risk'), lensRole('reliability')],
      fixFindingIds: [],
      validatorAttempts: [],
      unachievable: [],
    },
    ...overrides,
  });

export const primeHappyPath = (): void => {
  ports.store.read.mockResolvedValue(reviewingRecord());
  ports.runner.run.mockResolvedValue({ kind: 'completed', content: 'RAW' });
  vi.mocked(readAdmittedFindings).mockReturnValue([finding]);
  vi.mocked(selectRefuterClaims).mockReturnValue([finding]);
  vi.mocked(buildRefuterRequest).mockReturnValue({ kind: 'built', request: refuterRequest });
  vi.mocked(prepareRefuterPrompt).mockResolvedValue({ kind: 'ready', prompt: 'PROMPT' });
  vi.mocked(admitRefuterResult).mockReturnValue({ kind: 'admitted', role: refuterRole, verdicts: [] });
  vi.mocked(commitCapture).mockResolvedValue({ kind: 'committed', record: createCaptureRecord() });
};
