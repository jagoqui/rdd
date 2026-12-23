import {
  LINEAGE_ID,
  MAX_AUTHORIZATION_BYTES,
  MAX_LINE_BYTES,
  MAX_LINEAGE_BYTES,
  SHA256_IDENTITY,
} from '#review-repair/domain/repair-request/repair-request.constants.ts';
import type {
  ParsedRepairRequest,
  RawRepairRequest,
  RepairField,
} from '#review-repair/domain/repair-request/repair-request.model.ts';

const invalid = (field: RepairField): ParsedRepairRequest => ({ kind: 'invalid', field });

const isOneLine = (value: string | undefined): value is string =>
  value !== undefined &&
  value.trim().length > 0 &&
  !/[\r\n]/u.test(value) &&
  Buffer.byteLength(value.trim()) <= MAX_LINE_BYTES;

const isIdentity = (value: string | undefined): value is string => value !== undefined && SHA256_IDENTITY.test(value);

const isAuthorization = (value: string | undefined): value is string =>
  value !== undefined && value.length > 0 && Buffer.byteLength(value) <= MAX_AUTHORIZATION_BYTES;

// A preflight is read-only and names only the lineage; an execution always carries the digests and the signed text.
export const parseRepairRequest = (raw: RawRepairRequest): ParsedRepairRequest => {
  const { lineage, actor, reason, planDigest, inventoryRevision, maintainerAuthorization, preflight } = raw;
  if (lineage === undefined || lineage.length > MAX_LINEAGE_BYTES || !LINEAGE_ID.test(lineage)) {
    return invalid('lineage');
  }
  if (preflight === 'true') {
    return { kind: 'valid', request: { mode: 'preflight', lineage } };
  }
  if (!isOneLine(actor)) {
    return invalid('actor');
  }
  if (!isOneLine(reason)) {
    return invalid('reason');
  }
  if (!isIdentity(planDigest)) {
    return invalid('plan-digest');
  }
  if (!isIdentity(inventoryRevision)) {
    return invalid('inventory-revision');
  }
  if (!isAuthorization(maintainerAuthorization)) {
    return invalid('maintainer-authorization');
  }
  return {
    kind: 'valid',
    request: {
      mode: 'execute',
      lineage,
      actor: actor.trim(),
      reason: reason.trim(),
      planDigest,
      inventoryRevision,
      maintainerAuthorization,
    },
  };
};
