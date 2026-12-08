import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { findUnknownKey } from '#review-capture/domain/lens-result/find-unknown-key/find-unknown-key.ts';
import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';
import {
  INSPECTION_KEYS,
  PATHS_KEY,
  REASON_KEY,
  STATUS_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { Parsed } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { INSPECTION_STATUSES } from '#review-capture/domain/review-finding/review-finding.constants.ts';
import type { Inspection, InspectionStatus } from '#review-capture/domain/review-finding/review-finding.model.ts';

const readStatus = (value: unknown): InspectionStatus | undefined =>
  INSPECTION_STATUSES.find((status) => status === value);

const readPaths = (value: unknown): ReadonlyArray<string> | undefined =>
  Array.isArray(value) && value.every((path) => typeof path === 'string' && path !== '')
    ? value.map((path) => String(path))
    : undefined;

export const parseInspection = (value: unknown): Parsed<Inspection> => {
  if (!isRecord(value)) {
    return reject('malformed', 'inspection must be an object');
  }
  const unknownKey = findUnknownKey(value, INSPECTION_KEYS);
  if (unknownKey !== undefined) {
    return reject('unknown_field', `inspection.${unknownKey}`);
  }
  const status = readStatus(value[STATUS_KEY]);
  if (status === undefined) {
    return reject('malformed', 'inspection.status is not a supported status');
  }
  const paths = readPaths(value[PATHS_KEY]);
  if (paths === undefined) {
    return reject('malformed', 'inspection.paths must be an array of non empty strings');
  }
  const rawReason = value[REASON_KEY];
  if (rawReason === undefined) {
    return { kind: 'parsed', value: { status, paths } };
  }
  const reason = typeof rawReason === 'string' ? rawReason.trim() : '';
  if (reason === '') {
    return reject('malformed', 'inspection.reason must be a non empty string');
  }
  return { kind: 'parsed', value: { status, paths, reason } };
};
