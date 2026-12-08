import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import {
  INSPECTION_KEYS,
  INSPECTION_STATUS_COMPLETED,
  INSPECTION_STATUS_UNAVAILABLE,
  REASON_KEY,
  STATUS_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorInspectionParse } from '#review-capture/domain/validator/validator.model.ts';

const COMPLETED: ValidatorInspectionParse = { kind: 'parsed', inspection: { unavailable: false } };

export const parseValidatorInspection = (value: unknown, check: string): ValidatorInspectionParse => {
  if (value === undefined) {
    return COMPLETED;
  }
  if (!isPlainRecord(value)) {
    return rejectRole('malformed', `${check} inspection is not an object`);
  }
  if (!hasOnlyKeys(value, INSPECTION_KEYS)) {
    return rejectRole('unknown_field', `${check} inspection carries a field outside the contract`);
  }
  if (value[STATUS_KEY] === INSPECTION_STATUS_COMPLETED) {
    return COMPLETED;
  }
  const reason = value[REASON_KEY];
  if (value[STATUS_KEY] !== INSPECTION_STATUS_UNAVAILABLE) {
    return rejectRole('malformed', `${check} inspection.status must be completed or unavailable`);
  }
  if (typeof reason !== 'string' || reason.trim() === '') {
    return rejectRole('malformed', `${check} inspection.status is unavailable but names no reason`);
  }
  return { kind: 'parsed', inspection: { unavailable: true, reason: reason.trim() } };
};
