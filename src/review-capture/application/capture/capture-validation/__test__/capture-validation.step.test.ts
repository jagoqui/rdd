import {
  correction,
  planned,
  ports,
  primeHappyPath,
  record,
  request,
  reviewer,
  role,
  stepOf,
  unplanned,
  waiting,
} from '#review-capture/application/capture/capture-validation/__test__/capture-validation.fixture.ts';
import { captureValidation } from '#review-capture/application/capture/capture-validation/capture-validation.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';
import { settleValidation } from '#review-capture/domain/reduction/settle-validation/settle-validation.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';

vi.mock('#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts');
vi.mock('#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts');
vi.mock('#review-capture/application/correction/settle-correction/settle-correction.ts');
vi.mock('#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts');
vi.mock('#review-capture/domain/reduction/settle-validation/settle-validation.ts');
vi.mock('#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts');

describe('captureValidation commit step', () => {
  beforeEach(primeHappyPath);

  it('settles a verdict on the fresh record with the token taken before the commit', async () => {
    await captureValidation(ports, request);
    const update = { status: 'approved' as const, capture: record.capture, acknowledgementToken: 'TOKEN' };
    vi.mocked(settleValidation).mockReturnValue({ kind: 'update', update });
    const fresh = createCaptureRecord({ ...waiting, reviewer, capture: planned, revision: 'sha256:newer' });

    expect(stepOf()(fresh)).toEqual({ kind: 'next', update });
    expect(settleValidation).toHaveBeenCalledWith({
      capture: fresh.capture,
      outcome: { kind: 'verdict', outcome: 'passed', role, correction },
      acknowledgementToken: 'TOKEN',
    });
  });

  it('settles an inconclusive attempt by its digest only', async () => {
    vi.mocked(admitValidatorResult).mockReturnValue({ kind: 'inconclusive', attemptDigest: 'd1', reason: 'r' });
    await captureValidation(ports, request);
    vi.mocked(settleValidation).mockReturnValue({ kind: 'unchanged' });

    expect(stepOf()(record)).toEqual({ kind: 'unchanged' });
    expect(settleValidation).toHaveBeenCalledWith({
      capture: record.capture,
      outcome: { kind: 'inconclusive', attemptDigest: 'd1' },
      acknowledgementToken: 'TOKEN',
    });
  });

  it('refuses a fourth distinct attempt as exhausted', async () => {
    await captureValidation(ports, request);
    vi.mocked(settleValidation).mockReturnValue({ kind: 'exhausted' });

    expect(stepOf()(record)).toEqual({ kind: 'refused', reason: 'validator_attempts_exhausted' });
  });

  it.each([
    createCaptureRecord({ ...waiting, reviewer, capture: planned, status: 'escalated' }),
    createCaptureRecord({ ...waiting, reviewer, capture: planned, phaseRevision: 'sha256:other' }),
    createCaptureRecord({ ...waiting, reviewer, capture: unplanned }),
  ])('refuses when the fresh record is no longer bound to the request', async (fresh) => {
    await captureValidation(ports, request);

    expect(stepOf()(fresh)).toEqual({ kind: 'refused', reason: 'capture_binding_mismatch' });
    expect(settleValidation).not.toHaveBeenCalled();
  });

  it('refuses when the request hash no longer matches the fresh record', async () => {
    await captureValidation(ports, request);
    vi.mocked(planRequestHash).mockReturnValue('sha256:changed');

    expect(stepOf()(record)).toEqual({ kind: 'refused', reason: 'capture_binding_mismatch' });
    expect(settleValidation).not.toHaveBeenCalled();
  });
});
