import type { CommitStep } from '#review-capture/application/capture/capture.model.ts';
import { captureCorrectionPlan } from '#review-capture/application/capture/capture-correction-plan/capture-correction-plan.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { admitCorrectionLines } from '#review-capture/domain/correction-plan/admit-correction-lines/admit-correction-lines.ts';
import { buildCorrectionPlanRequest } from '#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts';
import type { CorrectionPlanRequest } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';
import { settleCorrectionPlan } from '#review-capture/domain/reduction/settle-correction-plan/settle-correction-plan.ts';

vi.mock('#review-capture/application/capture/commit-capture/commit-capture.ts');
vi.mock('#review-capture/domain/correction-plan/admit-correction-lines/admit-correction-lines.ts');
vi.mock('#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts');
vi.mock('#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts');
vi.mock('#review-capture/domain/reduction/settle-correction-plan/settle-correction-plan.ts');

const record = createCaptureRecord({
  status: 'correction_required',
  phaseRevision: 'sha256:phase',
  correctionBudget: 4,
  capture: { phaseEpoch: 1, admittedRoles: [], fixFindingIds: ['R3-001'], validatorAttempts: [], unachievable: [] },
});
const request = {
  lineage: record.lineage,
  phaseRevision: 'sha256:phase',
  requestHash: 'sha256:plan',
  correctionLines: 3,
};
const planRequest: CorrectionPlanRequest = {
  schema: 'rdd.review-correction-plan-request/v1',
  requestHash: 'sha256:plan',
  lineage: record.lineage,
  revision: 'sha256:phase',
  targetIdentity: record.target.identity,
  budget: 4,
  fixFindingIds: ['R3-001'],
  findings: [createFixFinding()],
};
const settled = { status: 'correction_required' as const, capture: { ...record.capture, phaseEpoch: 2 } };
const ports = { store: { read: vi.fn(), replace: vi.fn() } };

const primeHappyPath = (): void => {
  ports.store.read.mockResolvedValue(record);
  vi.mocked(readFixFindings).mockReturnValue([createFixFinding()]);
  vi.mocked(buildCorrectionPlanRequest).mockReturnValue({ kind: 'built', request: planRequest });
  vi.mocked(admitCorrectionLines).mockReturnValue({ kind: 'admitted', lines: 3 });
  vi.mocked(settleCorrectionPlan).mockReturnValue(settled);
  vi.mocked(commitCapture).mockResolvedValue({ kind: 'committed', record });
};

describe('captureCorrectionPlan', () => {
  beforeEach(primeHappyPath);

  it('admits the forecast against the frozen budget and commits the plan', async () => {
    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({ kind: 'planned', record });
    expect(readFixFindings).toHaveBeenCalledWith(record.capture);
    expect(buildCorrectionPlanRequest).toHaveBeenCalledWith({
      lineage: record.lineage,
      revision: 'sha256:phase',
      target: record.target,
      budget: 4,
      findings: [createFixFinding()],
    });
    expect(admitCorrectionLines).toHaveBeenCalledWith({ proposedLines: 3, remaining: 4 });
    expect(commitCapture).toHaveBeenCalledWith(ports.store, record.lineage, expect.any(Function));
  });

  it('passes a refused commit through', async () => {
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'refused', reason: 'capture_conflict' });

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_conflict',
    });
  });
});

describe('captureCorrectionPlan refusals', () => {
  beforeEach(primeHappyPath);

  it('refuses a missing record', async () => {
    ports.store.read.mockResolvedValue(undefined);

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it.each([
    ['a record that is not waiting for a correction', createCaptureRecord({ ...record, status: 'reviewing' })],
    ['another phase revision', createCaptureRecord({ ...record, phaseRevision: 'sha256:other' })],
  ])('refuses %s as a binding mismatch', async (_name, stale) => {
    ports.store.read.mockResolvedValue(stale);

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('refuses a second plan for the same review', async () => {
    ports.store.read.mockResolvedValue(
      createCaptureRecord({ ...record, capture: { ...record.capture, correction: { proposedLines: 2 } } }),
    );

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('refuses a record whose fix findings can no longer be read', async () => {
    vi.mocked(readFixFindings).mockReturnValue(undefined);

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(buildCorrectionPlanRequest).not.toHaveBeenCalled();
  });

  it('refuses a record that cannot produce a correction plan request', async () => {
    vi.mocked(buildCorrectionPlanRequest).mockReturnValue({ kind: 'rejected', reason: 'no_findings' });

    await expect(captureCorrectionPlan(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
  });

  it('refuses a request hash that is not the server-built plan request hash', async () => {
    await expect(captureCorrectionPlan(ports, { ...request, requestHash: 'sha256:forged' })).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(admitCorrectionLines).not.toHaveBeenCalled();
  });
});

describe('captureCorrectionPlan forecast', () => {
  beforeEach(primeHappyPath);

  it.each(['not_integer', 'not_positive'] as const)(
    'rejects a forecast that is %s and writes nothing',
    async (reason) => {
      vi.mocked(admitCorrectionLines).mockReturnValue({ kind: 'rejected', reason });

      await expect(captureCorrectionPlan(ports, { ...request, correctionLines: 0 })).resolves.toEqual({
        kind: 'rejected',
        reason,
      });
      expect(commitCapture).not.toHaveBeenCalled();
    },
  );

  it('refuses a forecast over the frozen budget without escalating or writing', async () => {
    vi.mocked(admitCorrectionLines).mockReturnValue({ kind: 'rejected', reason: 'over_remaining' });

    await expect(captureCorrectionPlan(ports, { ...request, correctionLines: 9 })).resolves.toEqual({
      kind: 'refused',
      reason: 'correction_budget_exceeded',
    });
    expect(commitCapture).not.toHaveBeenCalled();
  });
});

describe('captureCorrectionPlan commit step', () => {
  const stepOf = async (): Promise<CommitStep> => {
    await captureCorrectionPlan(ports, request);
    const [, , step] = vi.mocked(commitCapture).mock.calls[0] ?? [];
    if (step === undefined) {
      throw new Error('commitCapture was not called');
    }
    return step;
  };

  beforeEach(primeHappyPath);

  it('settles the admitted lines on the fresh record', async () => {
    const step = await stepOf();
    const fresh = createCaptureRecord({ ...record, revision: 'sha256:newer' });

    expect(step(fresh)).toEqual({ kind: 'next', update: settled });
    expect(settleCorrectionPlan).toHaveBeenCalledWith(fresh.capture, 3);
  });

  it('refuses when the fresh record already holds a correction', async () => {
    const step = await stepOf();
    const fresh = createCaptureRecord({ ...record, capture: { ...record.capture, correction: { proposedLines: 1 } } });

    expect(step(fresh)).toEqual({ kind: 'refused', reason: 'slot_unavailable' });
    expect(settleCorrectionPlan).not.toHaveBeenCalled();
  });
});
