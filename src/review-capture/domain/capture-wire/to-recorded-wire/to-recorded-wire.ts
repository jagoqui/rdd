import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { RECORDED_SCHEMA_ID } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type {
  CaptureWireOperation,
  RecordedOutcome,
  RecordedWire,
} from '#review-capture/domain/capture-wire/capture-wire.model.ts';

export const toRecordedWire = (
  operation: CaptureWireOperation,
  outcome: RecordedOutcome,
  lineage: string,
  record: CaptureRecord | undefined,
): RecordedWire => ({
  schema: RECORDED_SCHEMA_ID,
  operation,
  outcome,
  lineage_id: lineage,
  ...(record === undefined
    ? {}
    : { state: record.status, phase_revision: record.phaseRevision, store_revision: record.revision }),
});
