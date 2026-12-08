import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { planCorrection } from '#review-capture/domain/collect-plan/plan-correction/plan-correction.ts';
import { planRequestHash } from '#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts';

vi.mock('#review-capture/domain/correction-plan/plan-request-hash/plan-request-hash.ts');

const base = createCaptureRecord({ status: 'correction_required', agent: 'claude-code' });
const withCapture = (overrides: Partial<typeof base.capture>) =>
  createCaptureRecord({ status: 'correction_required', capture: { ...base.capture, ...overrides } });

describe('planCorrection', () => {
  beforeEach(() => {
    vi.mocked(planRequestHash).mockReturnValue('sha256:plan');
  });

  it('asks for the correction plan bound to the plan request hash before any correction exists', () => {
    expect(planCorrection(base)).toEqual({
      kind: 'collect',
      reason: 'correction_plan_required',
      phaseRevision: base.phaseRevision,
      inputs: [
        {
          role: 'correction_plan',
          operation: 'review.capture-correction-plan',
          arguments: [
            { name: 'lineage', value: base.lineage },
            { name: 'target', value: base.target.identity },
            { name: 'expected-revision', value: base.phaseRevision },
            { name: 'request-hash', value: 'sha256:plan' },
            { name: 'agent', value: 'claude-code' },
          ],
        },
      ],
    });
  });

  it('asks for the targeted validation once a correction was planned', () => {
    const record = withCapture({ correction: { proposedLines: 2 } });

    expect(planCorrection(record)).toMatchObject({
      kind: 'collect',
      reason: 'targeted_validation_required',
      inputs: [{ role: 'validator', operation: 'review.capture-validation' }],
    });
  });

  it('asks to recapture the validation after an inconclusive attempt', () => {
    expect(
      planCorrection(withCapture({ correction: { proposedLines: 2 }, validatorAttempts: ['sha256:a'] })),
    ).toMatchObject({
      reason: 'targeted_validation_inconclusive_recapture_required',
    });
  });

  it('stops once the three inconclusive attempts are spent', () => {
    const record = withCapture({
      correction: { proposedLines: 2 },
      validatorAttempts: ['sha256:a', 'sha256:b', 'sha256:c'],
    });

    expect(planCorrection(record)).toEqual({
      kind: 'stop',
      reason: 'captured_artifacts_unverifiable',
      phaseRevision: record.phaseRevision,
    });
  });

  it('stops when the correction request can no longer be built', () => {
    vi.mocked(planRequestHash).mockReturnValue(undefined);

    expect(planCorrection(base)).toEqual({
      kind: 'stop',
      reason: 'correction_request_unavailable',
      phaseRevision: base.phaseRevision,
    });
  });
});
