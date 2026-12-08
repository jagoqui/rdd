import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, DeclareCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';

const OPERATION = CAPTURE_OPERATION_IDS.unachievable;

export const toDeclareUnachievableWire = (lineage: string, outcome: DeclareCaptureOutcome): CaptureWire => {
  switch (outcome.kind) {
    case 'declared':
      return toRecordedWire(OPERATION, 'declared', lineage, outcome.record);
    case 'unchanged':
      return toRecordedWire(OPERATION, 'unchanged', lineage, undefined);
    case 'refused':
      return toRefusedWire(OPERATION, lineage, outcome.reason);
  }
};
