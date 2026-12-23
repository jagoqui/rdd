import {
  LINEAGE_ID,
  MAX_AUTHORIZATION_BYTES,
  MAX_LINE_BYTES,
  MAX_LINEAGE_BYTES,
  RECOVER_DISPOSITIONS,
  SHA256_IDENTITY,
} from '#review-recover/domain/recover-request/recover-request.constants.ts';
import type {
  ParsedRecoverRequest,
  RawRecoverRequest,
  RecoverField,
} from '#review-recover/domain/recover-request/recover-request.model.ts';

const invalid = (field: RecoverField): ParsedRecoverRequest => ({ kind: 'invalid', field });

const isLineage = (value: string | undefined): value is string =>
  value !== undefined && value.length <= MAX_LINEAGE_BYTES && LINEAGE_ID.test(value);

const isOneLine = (value: string | undefined): value is string =>
  value !== undefined &&
  value.trim().length > 0 &&
  !/[\r\n]/u.test(value) &&
  Buffer.byteLength(value.trim()) <= MAX_LINE_BYTES;

const isAuthorization = (value: string | undefined): value is string =>
  value !== undefined && value.length > 0 && Buffer.byteLength(value) <= MAX_AUTHORIZATION_BYTES;

// A preflight is read-only and names the predecessor, the successor id and the disposition; an execution also carries
// the predecessor revision the maintainer read, the actor, the reason and the signed text.
export const parseRecoverRequest = (raw: RawRecoverRequest): ParsedRecoverRequest => {
  const { predecessorLineage, successorLineage, expectedPredecessorRevision, actor, reason } = raw;
  const disposition = RECOVER_DISPOSITIONS.find((known) => known === raw.disposition);
  if (!isLineage(predecessorLineage)) {
    return invalid('predecessor-lineage');
  }
  if (!isLineage(successorLineage) || successorLineage === predecessorLineage) {
    return invalid('successor-lineage');
  }
  if (disposition === undefined) {
    return invalid('disposition');
  }
  const target = { predecessorLineage, successorLineage, disposition };
  if (raw.preflight === 'true') {
    return { kind: 'valid', request: { mode: 'preflight', ...target } };
  }
  const { maintainerAuthorization } = raw;
  if (expectedPredecessorRevision === undefined || !SHA256_IDENTITY.test(expectedPredecessorRevision)) {
    return invalid('expected-predecessor-revision');
  }
  if (!isOneLine(actor)) {
    return invalid('actor');
  }
  if (!isOneLine(reason)) {
    return invalid('reason');
  }
  if (!isAuthorization(maintainerAuthorization)) {
    return invalid('maintainer-authorization');
  }
  return {
    kind: 'valid',
    request: {
      mode: 'execute',
      ...target,
      expectedPredecessorRevision,
      actor: actor.trim(),
      reason: reason.trim(),
      maintainerAuthorization,
    },
  };
};
