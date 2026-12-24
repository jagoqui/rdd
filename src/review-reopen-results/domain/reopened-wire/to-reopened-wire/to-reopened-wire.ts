import type { ReopenedRole } from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';
import {
  REOPEN_OPERATION_ID,
  REOPENED_SCHEMA_ID,
} from '#review-reopen-results/domain/reopened-wire/reopened-wire.constants.ts';
import type {
  ReopenedRoleWire,
  ReopenedWire,
} from '#review-reopen-results/domain/reopened-wire/reopened-wire.model.ts';

const toRoleWire = ({
  role,
  lens,
  order,
  subjectHash,
  artifactDigest,
  resultHash,
}: ReopenedRole): ReopenedRoleWire => ({
  role,
  ...(lens === undefined ? {} : { lens }),
  selected_order: order,
  subject_hash: subjectHash,
  artifact_digest: artifactDigest,
  result_hash: resultHash,
});

export const toPreparedWire = (authorization: string, removed: ReadonlyArray<ReopenedRole>): ReopenedWire => ({
  schema: REOPENED_SCHEMA_ID,
  operation: REOPEN_OPERATION_ID,
  prepared: true,
  plan: { required_maintainer_authorization: authorization, removed: removed.map(toRoleWire) },
});

export const toReopenedWire = (
  record: {
    readonly lineage: string;
    readonly previousRevision: string;
    readonly revision: string;
    readonly status: string;
  },
  removed: ReadonlyArray<ReopenedRole>,
  replayed: boolean,
): ReopenedWire => ({
  schema: REOPENED_SCHEMA_ID,
  operation: REOPEN_OPERATION_ID,
  prepared: false,
  record: {
    lineage_id: record.lineage,
    previous_revision: record.previousRevision,
    revision: record.revision,
    state: record.status,
    removed: removed.map(toRoleWire),
    replayed,
  },
});
