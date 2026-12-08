import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type {
  CaptureWire,
  CorrectionPlanCaptureOutcome,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';

const OPERATION = CAPTURE_OPERATION_IDS.correctionPlan;

export const toCaptureCorrectionPlanWire = (lineage: string, outcome: CorrectionPlanCaptureOutcome): CaptureWire => {
  switch (outcome.kind) {
    case 'planned':
      return toRecordedWire(OPERATION, 'planned', lineage, outcome.record);
    case 'rejected':
      return toRejectedWire(OPERATION, lineage, outcome.reason);
    case 'refused':
      return toRefusedWire(OPERATION, lineage, outcome.reason);
  }
};
