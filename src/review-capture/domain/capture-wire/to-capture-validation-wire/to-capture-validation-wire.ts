import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, ValidationCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';
import { toUnavailableWire } from '#review-capture/domain/capture-wire/to-unavailable-wire/to-unavailable-wire.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

const OPERATION = CAPTURE_OPERATION_IDS.validation;

export const toCaptureValidationWire = (lineage: string, outcome: ValidationCaptureOutcome): CaptureWire => {
  return matchKind(outcome, {
    captured: ({ record }): CaptureWire => toRecordedWire(OPERATION, 'captured', lineage, record),
    inconclusive: ({ record }) => ({
      ...toRecordedWire(OPERATION, 'inconclusive', lineage, record),
      validator_attempts: record.capture.validatorAttempts.length,
    }),
    rejected: ({ rejection }) => toRejectedWire(OPERATION, lineage, rejection.reason),
    refused: ({ reason }) => toRefusedWire(OPERATION, lineage, reason),
    unavailable: ({ reason }) => toUnavailableWire(OPERATION, lineage, reason),
  });
};
