import {
  RECOVER_OPERATION_ID,
  RECOVERED_SCHEMA_ID,
} from '#review-recover/domain/recovered-wire/recovered-wire.constants.ts';
import type {
  RecoveredRecordSource,
  RecoveredWire,
} from '#review-recover/domain/recovered-wire/recovered-wire.model.ts';
import type { RecoveryBindingSubject } from '#review-recover/domain/recovery-binding/render-recovery-binding.model.ts';
import { renderRecoveryBinding } from '#review-recover/domain/recovery-binding/render-recovery-binding.ts';

// The actor and the reason are the maintainer's to choose, so the preview shows them as placeholders to fill in.
export const toPreflightWire = (subject: RecoveryBindingSubject): RecoveredWire => ({
  schema: RECOVERED_SCHEMA_ID,
  operation: RECOVER_OPERATION_ID,
  mode: 'preflight',
  plan: {
    predecessor_lineage: subject.predecessorLineage,
    predecessor_revision: subject.predecessorRevision,
    successor_lineage: subject.successorLineage,
    disposition: subject.disposition,
    repository: subject.repository,
    target_identity: subject.targetIdentity,
    authorization_template: renderRecoveryBinding(subject, { actor: '<actor>', reason: '<reason>' }),
  },
});

export const toRecoveredWire = (source: RecoveredRecordSource, replayed: boolean): RecoveredWire => ({
  schema: RECOVERED_SCHEMA_ID,
  operation: RECOVER_OPERATION_ID,
  mode: 'execute',
  record: {
    status: 'recovered',
    lineage_id: source.lineage,
    state: source.status,
    store_revision: source.revision,
    predecessor_lineage: source.recovery.predecessorLineage,
    predecessor_revision: source.recovery.predecessorRevision,
    disposition: source.recovery.disposition,
    projection: source.target.projection ?? 'workspace',
    target_identity: source.target.identity,
    authorization_sha256: source.recovery.authorizationSha256,
    recovered_at: source.recovery.recoveredAt,
    replayed,
  },
});
