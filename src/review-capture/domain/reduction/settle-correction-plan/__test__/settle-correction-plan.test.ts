import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { settleCorrectionPlan } from '#review-capture/domain/reduction/settle-correction-plan/settle-correction-plan.ts';

const { capture } = createCaptureRecord({ status: 'correction_required' });

describe('settleCorrectionPlan', () => {
  it('keeps the correction required and records the admitted forecast', () => {
    expect(settleCorrectionPlan(capture, 3)).toMatchObject({
      status: 'correction_required',
      capture: { correction: { proposedLines: 3 } },
    });
  });

  it('opens a new phase epoch so the phase revision changes', () => {
    const update = settleCorrectionPlan({ ...capture, phaseEpoch: 4 }, 3);

    expect(update.capture.phaseEpoch).toBe(5);
  });

  it('leaves every other capture field untouched and adds no token', () => {
    const update = settleCorrectionPlan({ ...capture, fixFindingIds: ['R3-001'], validatorAttempts: ['d'] }, 2);

    expect(update).toEqual({
      status: 'correction_required',
      capture: {
        ...capture,
        phaseEpoch: 1,
        fixFindingIds: ['R3-001'],
        validatorAttempts: ['d'],
        correction: { proposedLines: 2 },
      },
    });
  });
});
