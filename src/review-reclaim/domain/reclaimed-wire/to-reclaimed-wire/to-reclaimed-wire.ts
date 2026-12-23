import {
  RECLAIM_OPERATION_ID,
  RECLAIMED_SCHEMA_ID,
} from '#review-reclaim/domain/reclaimed-wire/reclaimed-wire.constants.ts';
import type { ReclaimedWire } from '#review-reclaim/domain/reclaimed-wire/reclaimed-wire.model.ts';

export const toReclaimedWire = (
  { lineage, reason, actor }: { readonly lineage: string; readonly reason: string; readonly actor: string },
  quarantinePath: string,
  residue: ReadonlyArray<string>,
): ReclaimedWire => ({
  schema: RECLAIMED_SCHEMA_ID,
  operation: RECLAIM_OPERATION_ID,
  action: 'reclaimed',
  lineage_id: lineage,
  reason,
  actor,
  quarantine_path: quarantinePath,
  residue: [...residue].sort(),
});
