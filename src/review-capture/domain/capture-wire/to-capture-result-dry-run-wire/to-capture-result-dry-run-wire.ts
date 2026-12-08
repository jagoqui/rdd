import {
  CAPTURE_OPERATION_IDS,
  DRY_RUN_SCHEMA_ID,
} from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { DryRunInput, DryRunWire } from '#review-capture/domain/capture-wire/capture-wire.model.ts';

export const toCaptureResultDryRunWire = ({ lineage, lens, order, subjectHash }: DryRunInput): DryRunWire => ({
  schema: DRY_RUN_SCHEMA_ID,
  operation: CAPTURE_OPERATION_IDS.lens,
  validation: 'accepted',
  lineage_id: lineage,
  lens,
  selected_order: order,
  subject_hash: subjectHash,
  admission_decision: 'completed',
});
