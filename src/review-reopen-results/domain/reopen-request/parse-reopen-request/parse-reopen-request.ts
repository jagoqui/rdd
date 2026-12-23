import {
  LENS_SEPARATOR,
  LINEAGE_ID,
  MAX_LINE_BYTES,
  MAX_LINEAGE_BYTES,
  REOPEN_LENSES,
  SHA256_IDENTITY,
} from '#review-reopen-results/domain/reopen-request/reopen-request.constants.ts';
import type {
  ParsedReopenRequest,
  RawReopenRequest,
  ReopenField,
  ReopenLens,
} from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';

const invalid = (field: ReopenField): ParsedReopenRequest => ({ kind: 'invalid', field });

const isOneLine = (value: string): boolean =>
  value.trim().length > 0 && !/[\r\n]/u.test(value) && Buffer.byteLength(value.trim()) <= MAX_LINE_BYTES;

const lensOf = (name: string): ReopenLens | undefined => REOPEN_LENSES.find((known) => known === name);

const parseLenses = (raw: string | undefined): ReadonlyArray<ReopenLens> | undefined => {
  const names = raw === undefined ? [] : raw.split(LENS_SEPARATOR);
  const lenses = names.flatMap((name) => lensOf(name) ?? []);
  return names.length > 0 && lenses.length === names.length && new Set(lenses).size === lenses.length
    ? lenses
    : undefined;
};

const isIdentity = (value: string | undefined): value is string => value !== undefined && SHA256_IDENTITY.test(value);

const isLineage = (value: string): boolean => value.length <= MAX_LINEAGE_BYTES && LINEAGE_ID.test(value);

// A preview never carries an authorization and an apply always does: the preview is how a maintainer learns the text.
export const parseReopenRequest = (raw: RawReopenRequest): ParsedReopenRequest => {
  const { lineage, expectedRevision, target, reason, actor, maintainerAuthorization } = raw;
  const quarantineLenses = parseLenses(raw.quarantineLens);
  const prepare = raw.prepare === 'true';
  if (lineage === undefined || !isLineage(lineage)) {
    return invalid('lineage');
  }
  if (!isIdentity(expectedRevision)) {
    return invalid('expected-revision');
  }
  if (!isIdentity(target)) {
    return invalid('target');
  }
  if (reason === undefined || !isOneLine(reason)) {
    return invalid('reason');
  }
  if (actor === undefined || !isOneLine(actor)) {
    return invalid('actor');
  }
  if (quarantineLenses === undefined) {
    return invalid('quarantine-lens');
  }
  if (prepare === (maintainerAuthorization !== undefined)) {
    return invalid('maintainer-authorization');
  }
  return {
    kind: 'valid',
    request: {
      lineage,
      expectedRevision,
      target,
      reason: reason.trim(),
      actor: actor.trim(),
      quarantineLenses,
      prepare,
      maintainerAuthorization: maintainerAuthorization ?? '',
    },
  };
};
