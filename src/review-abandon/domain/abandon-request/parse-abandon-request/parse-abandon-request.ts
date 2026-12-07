import {
  ABANDON_REASONS,
  LINEAGE_ID,
  MAX_ACTOR_BYTES,
  MAX_LINEAGE_BYTES,
  SHA256_IDENTITY,
} from '#review-abandon/domain/abandon-request/abandon-request.constants.ts';
import type {
  AbandonField,
  ParsedAbandonRequest,
  RawAbandonRequest,
} from '#review-abandon/domain/abandon-request/abandon-request.model.ts';

const invalid = (field: AbandonField): ParsedAbandonRequest => ({ kind: 'invalid', field });

const isOneLineActor = (value: string): boolean =>
  value.trim().length > 0 && !/[\r\n]/u.test(value) && Buffer.byteLength(value.trim()) <= MAX_ACTOR_BYTES;

// A missing authorization is not malformed: the use case answers it with the binding the maintainer must send back.
export const parseAbandonRequest = ({
  lineage,
  expectedRevision,
  reason,
  actor,
  maintainerAuthorization,
}: RawAbandonRequest): ParsedAbandonRequest => {
  if (lineage === undefined || lineage.length > MAX_LINEAGE_BYTES || !LINEAGE_ID.test(lineage)) {
    return invalid('lineage');
  }
  if (expectedRevision === undefined || !SHA256_IDENTITY.test(expectedRevision)) {
    return invalid('expected-revision');
  }
  const knownReason = ABANDON_REASONS.find((known) => known === reason);
  if (knownReason === undefined) {
    return invalid('reason');
  }
  if (actor === undefined || !isOneLineActor(actor)) {
    return invalid('actor');
  }
  return {
    kind: 'valid',
    request: {
      lineage,
      expectedRevision,
      reason: knownReason,
      actor: actor.trim(),
      maintainerAuthorization: maintainerAuthorization ?? '',
    },
  };
};
