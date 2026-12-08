import {
  committedRecord,
  fixTarget,
  limits,
  planned,
  ports,
  primeHappyPath,
  record,
  request,
  reviewer,
  unplanned,
  waiting,
} from '#review-capture/application/capture/capture-validation/__test__/capture-validation.fixture.ts';
import { captureValidation } from '#review-capture/application/capture/capture-validation/capture-validation.ts';
import { commitValidation } from '#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts';
import { prepareValidatorPrompt } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts';
import { settleCorrection } from '#review-capture/application/correction/settle-correction/settle-correction.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { createValidatorRequest } from '#review-capture/domain/validator/__test__/validator.fixture.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';

vi.mock('#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts');
vi.mock('#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts');
vi.mock('#review-capture/application/correction/settle-correction/settle-correction.ts');
vi.mock('#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts');
vi.mock('#review-capture/domain/reduction/settle-validation/settle-validation.ts');
vi.mock('#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts');

describe('captureValidation', () => {
  beforeEach(primeHappyPath);

  it('freezes the correction, runs the validator outside the lock and commits the verdict', async () => {
    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'captured', record: committedRecord });

    expect(ports.contexts.read).toHaveBeenCalledWith(record.target, limits);
    expect(settleCorrection).toHaveBeenCalledWith(ports, {
      previousTarget: record.target,
      originalPaths: ['src/a.ts', 'src/b.ts'],
      budget: 4,
      proposedLines: 3,
      fixFindingIds: ['R3-001'],
    });
    expect(prepareValidatorPrompt).toHaveBeenCalledWith(ports, {
      record,
      fixTarget,
      changedPaths: ['src/a.ts'],
      requestHash: 'sha256:validation',
    });
    expect(ports.runner.run).toHaveBeenCalledWith({ reviewer, role: 'validator', prompt: 'PROMPT' });
    expect(admitValidatorResult).toHaveBeenCalledWith({ raw: 'RAW', request: createValidatorRequest() });
    expect(commitValidation).toHaveBeenCalledTimes(1);
  });

  it('reports an inconclusive attempt with the committed record', async () => {
    vi.mocked(admitValidatorResult).mockReturnValue({
      kind: 'inconclusive',
      attemptDigest: 'd1',
      reason: 'no evidence',
    });
    vi.mocked(commitValidation).mockResolvedValue({ kind: 'unchanged', record });

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'inconclusive',
      record,
      reason: 'no evidence',
    });
  });

  it('passes a refused inconclusive commit through', async () => {
    vi.mocked(admitValidatorResult).mockReturnValue({ kind: 'inconclusive', attemptDigest: 'd4', reason: 'r' });
    vi.mocked(commitValidation).mockResolvedValue({ kind: 'refused', reason: 'validator_attempts_exhausted' });

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'validator_attempts_exhausted',
    });
  });

  it('passes a refused commit through', async () => {
    vi.mocked(commitValidation).mockResolvedValue({ kind: 'refused', reason: 'validator_attempts_exhausted' });

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'validator_attempts_exhausted',
    });
  });
});

describe('captureValidation before the validator', () => {
  beforeEach(primeHappyPath);

  it('refuses a missing record', async () => {
    ports.store.read.mockResolvedValue(undefined);

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'record_missing' });
  });

  it.each([
    ['a record that is not waiting for a correction', createCaptureRecord({ ...record, status: 'reviewing' })],
    ['another phase revision', createCaptureRecord({ ...record, phaseRevision: 'sha256:other' })],
    ['a record without an accepted plan', createCaptureRecord({ ...waiting, reviewer, capture: unplanned })],
  ])('refuses %s as a binding mismatch', async (_name, stale) => {
    ports.store.read.mockResolvedValue(stale);

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(settleCorrection).not.toHaveBeenCalled();
  });
});

describe('captureValidation request binding', () => {
  beforeEach(primeHappyPath);

  it('refuses a request hash that is not the one the server derives from the record', async () => {
    await expect(captureValidation(ports, { ...request, requestHash: 'sha256:forged' })).resolves.toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(settleCorrection).not.toHaveBeenCalled();
    expect(ports.runner.run).not.toHaveBeenCalled();
  });

  it('refuses once the three inconclusive attempts are spent, before any backend call', async () => {
    ports.store.read.mockResolvedValue(
      createCaptureRecord({
        ...waiting,
        reviewer,
        capture: { ...planned, validatorAttempts: ['d1', 'd2', 'd3'] },
      }),
    );

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'validator_attempts_exhausted',
    });
    expect(settleCorrection).not.toHaveBeenCalled();
    expect(ports.runner.run).not.toHaveBeenCalled();
  });

  it('refuses a record that froze no reviewer backend', async () => {
    ports.store.read.mockResolvedValue(createCaptureRecord({ ...waiting, capture: planned }));

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'reviewer_unavailable',
    });
    expect(settleCorrection).not.toHaveBeenCalled();
  });

  it.each([
    [{ kind: 'unreadable', reason: 'x' }, 'candidate_unreadable'],
    [{ kind: 'over_budget', bytes: 1 }, 'lens_context_budget_exceeded'],
  ])('refuses an original candidate that reads as %o', async (outcome, reason) => {
    ports.contexts.read.mockResolvedValue(outcome);

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'refused', reason });
    expect(settleCorrection).not.toHaveBeenCalled();
  });

  it('reports an unavailable freeze without touching the record', async () => {
    vi.mocked(settleCorrection).mockResolvedValue({ kind: 'unavailable', reason: 'git_failed' });

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'unavailable', reason: 'git_failed' });
    expect(commitValidation).not.toHaveBeenCalled();
  });

  it('refuses an empty correction without writing', async () => {
    vi.mocked(settleCorrection).mockResolvedValue({ kind: 'empty_correction' });

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'refused', reason: 'empty_correction' });
    expect(commitValidation).not.toHaveBeenCalled();
  });
});
