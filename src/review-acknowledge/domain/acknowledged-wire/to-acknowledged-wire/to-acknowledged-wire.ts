import {
  ACKNOWLEDGE_OPERATION_ID,
  ACKNOWLEDGED_SCHEMA_ID,
} from '#review-acknowledge/domain/acknowledged-wire/acknowledged-wire.constants.ts';
import type { AcknowledgedWire } from '#review-acknowledge/domain/acknowledged-wire/acknowledged-wire.model.ts';
import type { ApprovedAuthority } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';

export const toAcknowledgedWire = ({ revision, state }: ApprovedAuthority): AcknowledgedWire => ({
  schema: ACKNOWLEDGED_SCHEMA_ID,
  operation: ACKNOWLEDGE_OPERATION_ID,
  action: 'acknowledged',
  lineage_id: state.lineage,
  target_identity: state.target.identity,
  consumed_revision: revision,
  authority: 'burned',
});
