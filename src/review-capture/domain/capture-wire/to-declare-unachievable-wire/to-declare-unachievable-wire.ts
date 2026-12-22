import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, DeclareCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

const OPERATION = CAPTURE_OPERATION_IDS.unachievable;

export const toDeclareUnachievableWire = (lineage: string, outcome: DeclareCaptureOutcome): CaptureWire => {
  return matchKind(outcome, {
    declared: ({ record }): CaptureWire => toRecordedWire(OPERATION, 'declared', lineage, record),
    unchanged: () => toRecordedWire(OPERATION, 'unchanged', lineage, undefined),
    refused: ({ reason }) => toRefusedWire(OPERATION, lineage, reason),
  });
};
