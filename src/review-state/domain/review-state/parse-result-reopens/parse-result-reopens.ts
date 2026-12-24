import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { oneOf } from '#review-state/domain/review-state/one-of/one-of.ts';
import { CAPTURE_ROLES, REVIEW_LENSES } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReopenedResultRef, ResultReopen } from '#review-state/domain/review-state/review-state.model.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';

const parseList = <T>(value: unknown, parseItem: (item: unknown) => T | undefined): ReadonlyArray<T> | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items = value.map((item: unknown) => parseItem(item)).filter(isDefined);
  return items.length === value.length ? items : undefined;
};

const parseRef = (value: unknown): ReopenedResultRef | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { role: rawRole, lens: rawLens, order, subjectHash, artifactDigest, resultHash } = value;
  const role = oneOf(CAPTURE_ROLES, rawRole);
  const lens = rawLens === undefined ? undefined : oneOf(REVIEW_LENSES, rawLens);
  const isValid =
    role !== undefined &&
    (rawLens === undefined || lens !== undefined) &&
    isCount(order) &&
    typeof subjectHash === 'string' &&
    typeof artifactDigest === 'string' &&
    typeof resultHash === 'string';
  return isValid
    ? { role, ...(lens === undefined ? {} : { lens }), order, subjectHash, artifactDigest, resultHash }
    : undefined;
};

const parseReopen = (value: unknown): ResultReopen | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const { reason, actor, previousRevision, quarantineLenses, removed, reopenedAt } = value;
  const lenses = parseList(quarantineLenses, (item) => oneOf(REVIEW_LENSES, item));
  const refs = parseList(removed, parseRef);
  const isValid =
    typeof reason === 'string' &&
    typeof actor === 'string' &&
    typeof previousRevision === 'string' &&
    typeof reopenedAt === 'string' &&
    lenses !== undefined &&
    refs !== undefined;
  return isValid ? { reason, actor, previousRevision, quarantineLenses: lenses, removed: refs, reopenedAt } : undefined;
};

export const parseResultReopens = (value: unknown): ReadonlyArray<ResultReopen> | undefined =>
  parseList(value, parseReopen);
