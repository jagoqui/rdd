import { REFUSED_SCHEMA_ID } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type {
  CaptureWireOperation,
  CaptureWireRefusal,
  RefusedWire,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';

export const toRefusedWire = (
  operation: CaptureWireOperation,
  lineage: string,
  reason: CaptureWireRefusal,
): RefusedWire => ({
  schema: REFUSED_SCHEMA_ID,
  operation,
  lineage_id: lineage,
  outcome: 'refused',
  reason,
});
