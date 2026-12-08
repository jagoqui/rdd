import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, WithdrawCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';

const OPERATION = CAPTURE_OPERATION_IDS.unachievable;

export const toWithdrawUnachievableWire = (lineage: string, outcome: WithdrawCaptureOutcome): CaptureWire => {
  if (outcome.kind === 'refused') {
    return toRefusedWire(OPERATION, lineage, outcome.reason);
  }
  return {
    ...toRecordedWire(OPERATION, 'withdrawn', lineage, outcome.removed ? outcome.record : undefined),
    removed: outcome.removed,
  };
};
