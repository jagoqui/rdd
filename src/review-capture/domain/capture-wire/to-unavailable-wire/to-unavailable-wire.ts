import {
  UNAVAILABLE_REASON_FALLBACK,
  UNAVAILABLE_REASON_PATTERN,
  UNAVAILABLE_SCHEMA_ID,
} from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWireOperation, UnavailableWire } from '#review-capture/domain/capture-wire/capture-wire.model.ts';

export const toUnavailableWire = (
  operation: CaptureWireOperation,
  lineage: string,
  reason: string,
): UnavailableWire => ({
  schema: UNAVAILABLE_SCHEMA_ID,
  operation,
  lineage_id: lineage,
  outcome: 'unavailable',
  reason: UNAVAILABLE_REASON_PATTERN.test(reason) ? reason : UNAVAILABLE_REASON_FALLBACK,
});
