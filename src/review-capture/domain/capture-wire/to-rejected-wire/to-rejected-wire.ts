import { REJECTED_SCHEMA_ID } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type {
  CaptureWireOperation,
  CaptureWireRejection,
  RejectedWire,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';

export const toRejectedWire = (
  operation: CaptureWireOperation,
  lineage: string,
  reason: CaptureWireRejection,
): RejectedWire => ({
  schema: REJECTED_SCHEMA_ID,
  operation,
  lineage_id: lineage,
  outcome: 'rejected',
  reason,
});
