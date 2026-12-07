import {
  committedRecord,
  correction,
  ports,
  primeHappyPath,
  record,
  request,
  stepOf,
  withinBudget,
} from '#review-capture/application/capture/capture-validation/__test__/capture-validation.fixture.ts';
import { captureValidation } from '#review-capture/application/capture/capture-validation/capture-validation.ts';
import { commitValidation } from '#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts';
import { prepareValidatorPrompt } from '#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts';
import type { SettledCorrection } from '#review-capture/application/correction/correction.model.ts';
import { settleCorrection } from '#review-capture/application/correction/settle-correction/settle-correction.ts';
import { settleValidation } from '#review-capture/domain/reduction/settle-validation/settle-validation.ts';
import { admitValidatorResult } from '#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts';

vi.mock('#review-capture/application/capture/capture-validation/commit-validation/commit-validation.ts');
vi.mock('#review-capture/application/capture/prepare-validator-prompt/prepare-validator-prompt.ts');
vi.mock('#review-capture/application/correction/settle-correction/settle-correction.ts');
vi.mock('#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts');
vi.mock('#review-capture/domain/reduction/settle-validation/settle-validation.ts');
vi.mock('#review-capture/domain/validator/admit-validator-result/admit-validator-result.ts');

describe('captureValidation over the budget', () => {
  const overBudget: SettledCorrection = {
    ...withinBudget,
    nextStatus: 'escalated',
    evaluation: { outcome: 'over_budget', actualLines: 9, budget: 4 },
    actualLines: 9,
  };

  beforeEach(() => {
    primeHappyPath();
    vi.mocked(settleCorrection).mockResolvedValue(overBudget);
  });

  it('escalates without calling the validator and stores the measured correction', async () => {
    const outcome = await captureValidation(ports, request);

    expect(outcome).toEqual({ kind: 'captured', record: committedRecord });
    expect(prepareValidatorPrompt).not.toHaveBeenCalled();
    expect(ports.runner.run).not.toHaveBeenCalled();
    expect(commitValidation).toHaveBeenCalledTimes(1);
  });

  it('settles an over budget outcome carrying the frozen correction', async () => {
    await captureValidation(ports, request);
    const step = stepOf();
    vi.mocked(settleValidation).mockReturnValue({ kind: 'unchanged' });

    step(record);

    expect(settleValidation).toHaveBeenCalledWith({
      capture: record.capture,
      outcome: { kind: 'over_budget', correction: { ...correction, actualLines: 9 } },
      acknowledgementToken: 'TOKEN',
    });
  });
});

describe('captureValidation validator failures', () => {
  beforeEach(primeHappyPath);

  it('reports a refused prompt and never calls the validator', async () => {
    vi.mocked(prepareValidatorPrompt).mockResolvedValue({ kind: 'refused', reason: 'lens_context_budget_exceeded' });

    await expect(captureValidation(ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'lens_context_budget_exceeded',
    });
    expect(ports.runner.run).not.toHaveBeenCalled();
  });

  it('reports an unavailable backend without touching the record', async () => {
    ports.runner.run.mockResolvedValue({ kind: 'failed', reason: 'timeout' });

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'unavailable', reason: 'timeout' });
    expect(commitValidation).not.toHaveBeenCalled();
  });

  it('hands a rejected admission back and consumes nothing', async () => {
    const rejection = { kind: 'rejected' as const, reason: 'malformed' as const, detail: 'not json' };
    vi.mocked(admitValidatorResult).mockReturnValue(rejection);

    await expect(captureValidation(ports, request)).resolves.toEqual({ kind: 'rejected', rejection });
    expect(commitValidation).not.toHaveBeenCalled();
  });
});
