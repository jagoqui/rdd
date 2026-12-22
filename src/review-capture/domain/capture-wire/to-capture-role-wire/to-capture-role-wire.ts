import type {
  CaptureWire,
  CaptureWireOperation,
  RoleCaptureOutcome,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';
import { toUnavailableWire } from '#review-capture/domain/capture-wire/to-unavailable-wire/to-unavailable-wire.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

export const toCaptureRoleWire = (
  operation: CaptureWireOperation,
  lineage: string,
  outcome: RoleCaptureOutcome,
): CaptureWire => {
  return matchKind(outcome, {
    captured: ({ record }): CaptureWire => toRecordedWire(operation, 'captured', lineage, record),
    rejected: ({ rejection }) => toRejectedWire(operation, lineage, rejection.reason),
    refused: ({ reason }) => toRefusedWire(operation, lineage, reason),
    unavailable: ({ reason }) => toUnavailableWire(operation, lineage, reason),
  });
};
