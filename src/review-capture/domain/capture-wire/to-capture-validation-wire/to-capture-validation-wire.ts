import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, ValidationCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';
import { toUnavailableWire } from '#review-capture/domain/capture-wire/to-unavailable-wire/to-unavailable-wire.ts';

const OPERATION = CAPTURE_OPERATION_IDS.validation;

export const toCaptureValidationWire = (lineage: string, outcome: ValidationCaptureOutcome): CaptureWire => {
  switch (outcome.kind) {
    case 'captured':
      return toRecordedWire(OPERATION, 'captured', lineage, outcome.record);
    case 'inconclusive':
      return {
        ...toRecordedWire(OPERATION, 'inconclusive', lineage, outcome.record),
        validator_attempts: outcome.record.capture.validatorAttempts.length,
      };
    case 'rejected':
      return toRejectedWire(OPERATION, lineage, outcome.rejection.reason);
    case 'refused':
      return toRefusedWire(OPERATION, lineage, outcome.reason);
    case 'unavailable':
      return toUnavailableWire(OPERATION, lineage, outcome.reason);
  }
};
