import type { CaptureUpdate, RecordCapture } from '#review-capture/domain/capture-record/capture-record.model.ts';

export const settleCorrectionPlan = (capture: RecordCapture, proposedLines: number): CaptureUpdate => ({
  status: 'correction_required',
  capture: { ...capture, phaseEpoch: capture.phaseEpoch + 1, correction: { proposedLines } },
});
