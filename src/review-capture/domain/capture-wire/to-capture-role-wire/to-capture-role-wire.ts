import type {
  CaptureWire,
  CaptureWireOperation,
  RoleCaptureOutcome,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toRecordedWire } from '#review-capture/domain/capture-wire/to-recorded-wire/to-recorded-wire.ts';
import { toRefusedWire } from '#review-capture/domain/capture-wire/to-refused-wire/to-refused-wire.ts';
import { toRejectedWire } from '#review-capture/domain/capture-wire/to-rejected-wire/to-rejected-wire.ts';
import { toUnavailableWire } from '#review-capture/domain/capture-wire/to-unavailable-wire/to-unavailable-wire.ts';

export const toCaptureRoleWire = (
  operation: CaptureWireOperation,
  lineage: string,
  outcome: RoleCaptureOutcome,
): CaptureWire => {
  switch (outcome.kind) {
    case 'captured':
      return toRecordedWire(operation, 'captured', lineage, outcome.record);
    case 'rejected':
      return toRejectedWire(operation, lineage, outcome.rejection.reason);
    case 'refused':
      return toRefusedWire(operation, lineage, outcome.reason);
    case 'unavailable':
      return toUnavailableWire(operation, lineage, outcome.reason);
  }
};
