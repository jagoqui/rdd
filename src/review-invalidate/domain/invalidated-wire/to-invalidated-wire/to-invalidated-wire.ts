import {
  INVALIDATE_OPERATION_ID,
  INVALIDATED_SCHEMA_ID,
} from '#review-invalidate/domain/invalidated-wire/invalidated-wire.constants.ts';
import type { InvalidatedWire } from '#review-invalidate/domain/invalidated-wire/invalidated-wire.model.ts';

export const toInvalidatedWire = (lineage: string, revision: string): InvalidatedWire => ({
  schema: INVALIDATED_SCHEMA_ID,
  operation: INVALIDATE_OPERATION_ID,
  lineage_id: lineage,
  state: 'invalidated',
  store_revision: revision,
});
