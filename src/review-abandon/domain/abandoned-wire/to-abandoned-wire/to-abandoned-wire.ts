import type { AbandonReason } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import {
  ABANDON_OPERATION_ID,
  ABANDONED_SCHEMA_ID,
} from '#review-abandon/domain/abandoned-wire/abandoned-wire.constants.ts';
import type { AbandonedWire } from '#review-abandon/domain/abandoned-wire/abandoned-wire.model.ts';

export const toAbandonedWire = (lineage: string, reason: AbandonReason): AbandonedWire => ({
  schema: ABANDONED_SCHEMA_ID,
  operation: ABANDON_OPERATION_ID,
  action: 'abandoned',
  lineage_id: lineage,
  reason,
  authority: 'discarded',
});
