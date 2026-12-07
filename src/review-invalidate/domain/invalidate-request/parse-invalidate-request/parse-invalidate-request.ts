import {
  LINEAGE_ID,
  MAX_LINEAGE_BYTES,
  MAX_REASON_BYTES,
  SHA256_IDENTITY,
} from '#review-invalidate/domain/invalidate-request/invalidate-request.constants.ts';
import type {
  InvalidateField,
  ParsedInvalidateRequest,
  RawInvalidateRequest,
} from '#review-invalidate/domain/invalidate-request/invalidate-request.model.ts';

const invalid = (field: InvalidateField): ParsedInvalidateRequest => ({ kind: 'invalid', field });

const isOneLineReason = (value: string): boolean =>
  value.trim().length > 0 && !/[\r\n]/u.test(value) && Buffer.byteLength(value) <= MAX_REASON_BYTES;

export const parseInvalidateRequest = ({
  lineage,
  expectedRevision,
  reason,
}: RawInvalidateRequest): ParsedInvalidateRequest => {
  if (lineage === undefined || lineage.length > MAX_LINEAGE_BYTES || !LINEAGE_ID.test(lineage)) {
    return invalid('lineage');
  }
  if (expectedRevision === undefined || !SHA256_IDENTITY.test(expectedRevision)) {
    return invalid('expected-revision');
  }
  if (reason === undefined || !isOneLineReason(reason)) {
    return invalid('reason');
  }
  return { kind: 'valid', request: { lineage, expectedRevision, reason: reason.trim() } };
};
