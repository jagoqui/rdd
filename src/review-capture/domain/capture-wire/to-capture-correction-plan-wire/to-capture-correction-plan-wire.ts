import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type {
  CaptureWire,
  CorrectionPlanCaptureOutcome,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

const OPERATION = CAPTURE_OPERATION_IDS.correctionPlan;

export const toCaptureCorrectionPlanWire = (lineage: string, outcome: CorrectionPlanCaptureOutcome): CaptureWire => {
  return matchKind(outcome, {
    planned: ({ record }): CaptureWire => toRecordedWire(OPERATION, 'planned', lineage, record),
    rejected: ({ reason }) => toRejectedWire(OPERATION, lineage, reason),
    refused: ({ reason }) => toRefusedWire(OPERATION, lineage, reason),
  });
};
