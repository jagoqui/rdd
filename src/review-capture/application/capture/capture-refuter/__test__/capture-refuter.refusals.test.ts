import {
  lensRole,
  ports,
  primeHappyPath,
  refuterRole,
  request,
  reviewingRecord,
} from '#review-capture/application/capture/capture-refuter/__test__/capture-refuter.fixture.ts';
import { captureRefuter } from '#review-capture/application/capture/capture-refuter/capture-refuter.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareRefuterPrompt } from '#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import { buildRefuterRequest } from '#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts';

vi.mock('#review-capture/application/capture/commit-capture/commit-capture.ts');
vi.mock('#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts');
vi.mock('#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts');
vi.mock('#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts');
vi.mock('#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts');
vi.mock('#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts');
vi.mock('#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts');

const expectRefusedBeforeRun = async (reason: string): Promise<void> => {
  await expect(captureRefuter(ports, request)).resolves.toEqual({ kind: 'refused', reason });
  expect(ports.runner.run).not.toHaveBeenCalled();
};

describe('captureRefuter refusals', () => {
  beforeEach(primeHappyPath);

  it('refuses a missing record', async () => {
    ports.store.read.mockResolvedValue(undefined);

    await expect(captureRefuter(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it('refuses a record that is no longer reviewing', async () => {
    ports.store.read.mockResolvedValue(reviewingRecord({ status: 'correction_required' }));

    await expectRefusedBeforeRun('capture_binding_mismatch');
  });

  it('refuses a request bound to another phase revision', async () => {
    ports.store.read.mockResolvedValue(reviewingRecord({ phaseRevision: 'sha256:other' }));

    await expectRefusedBeforeRun('capture_binding_mismatch');
  });

  it('refuses while a selected lens has no admitted result', async () => {
    ports.store.read.mockResolvedValue(
      reviewingRecord({ capture: { ...reviewingRecord().capture, admittedRoles: [lensRole('risk')] } }),
    );

    await expectRefusedBeforeRun('capture_binding_mismatch');
  });

  it('refuses a record that already holds a refuter result', async () => {
    ports.store.read.mockResolvedValue(
      reviewingRecord({
        capture: {
          ...reviewingRecord().capture,
          admittedRoles: [lensRole('risk'), lensRole('reliability'), refuterRole],
        },
      }),
    );

    await expectRefusedBeforeRun('slot_unavailable');
  });

  it('refuses a record that froze no reviewer backend', async () => {
    ports.store.read.mockResolvedValue(createCaptureRecord({ capture: reviewingRecord().capture }));

    await expectRefusedBeforeRun('reviewer_unavailable');
  });
});

describe('captureRefuter backend and admission', () => {
  beforeEach(primeHappyPath);

  it('refuses when there is nothing to refute', async () => {
    vi.mocked(buildRefuterRequest).mockReturnValue({ kind: 'rejected', reason: 'no_claims' });

    await expectRefusedBeforeRun('slot_unavailable');
  });

  it('refuses when the prompt cannot be built and never calls the backend', async () => {
    vi.mocked(prepareRefuterPrompt).mockResolvedValue({ kind: 'refused', reason: 'candidate_unreadable' });

    await expectRefusedBeforeRun('candidate_unreadable');
  });

  it('reports an unavailable backend without touching the record', async () => {
    ports.runner.run.mockResolvedValue({ kind: 'failed', reason: 'timeout' });

    await expect(captureRefuter(ports, request)).resolves.toEqual({ kind: 'unavailable', reason: 'timeout' });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('hands a rejected admission back and leaves the slot open', async () => {
    const rejection = { kind: 'rejected' as const, reason: 'coverage' as const, detail: 'bad' };
    vi.mocked(admitRefuterResult).mockReturnValue(rejection);

    await expect(captureRefuter(ports, request)).resolves.toEqual({ kind: 'rejected', rejection });
    expect(commitCapture).not.toHaveBeenCalled();
  });

  it('passes a refused commit through', async () => {
    vi.mocked(commitCapture).mockResolvedValue({ kind: 'refused', reason: 'capture_conflict' });

    await expect(captureRefuter(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'capture_conflict' });
  });
});
