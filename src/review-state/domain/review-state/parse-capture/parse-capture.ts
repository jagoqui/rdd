import { isCount } from '#review-state/domain/review-state/is-count/is-count.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseAdmittedRole } from '#review-state/domain/review-state/parse-admitted-role/parse-admitted-role.ts';
import { parseCorrection } from '#review-state/domain/review-state/parse-correction/parse-correction.ts';
import { parseUnachievableLens } from '#review-state/domain/review-state/parse-unachievable-lens/parse-unachievable-lens.ts';
import type { ReviewCapture } from '#review-state/domain/review-state/review-state.model.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';

const parseList = <T>(value: unknown, parseItem: (item: unknown) => T | undefined): ReadonlyArray<T> | undefined => {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items = value.map((item: unknown) => parseItem(item)).filter(isDefined);
  return items.length === value.length ? items : undefined;
};

const parseText = (item: unknown): string | undefined => (typeof item === 'string' ? item : undefined);

export const parseCapture = (value: unknown): ReviewCapture | undefined => {
  if (!isRecord(value)) {
    return undefined;
  }
  const {
    phaseEpoch,
    admittedRoles,
    fixFindingIds,
    correction: rawCorrection,
    validatorAttempts,
    unachievable,
  } = value;
  const correction = rawCorrection === undefined ? undefined : parseCorrection(rawCorrection);
  const roles = parseList(admittedRoles, parseAdmittedRole);
  const findingIds = parseList(fixFindingIds, parseText);
  const attempts = parseList(validatorAttempts, parseText);
  const slots = parseList(unachievable, parseUnachievableLens);
  const isValid =
    isCount(phaseEpoch) &&
    roles !== undefined &&
    findingIds !== undefined &&
    attempts !== undefined &&
    slots !== undefined &&
    (rawCorrection === undefined || correction !== undefined);
  if (!isValid) {
    return undefined;
  }
  return {
    phaseEpoch,
    admittedRoles: roles,
    fixFindingIds: findingIds,
    ...(correction === undefined ? {} : { correction }),
    validatorAttempts: attempts,
    unachievable: slots,
  };
};
