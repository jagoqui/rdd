import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';
import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';
import { parseValidatorInspection } from '#review-capture/domain/validator/parse-validator-inspection/parse-validator-inspection.ts';
import { parseValidatorRegression } from '#review-capture/domain/validator/parse-validator-regression/parse-validator-regression.ts';
import {
  CHECK_KEYS,
  EVIDENCE_KEY,
  INSPECTION_KEY,
  PASSED_KEY,
  REGRESSIONS_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorCheckParse, ValidatorRegression } from '#review-capture/domain/validator/validator.model.ts';

type RegressionsParse =
  | { readonly kind: 'parsed'; readonly regressions: ReadonlyArray<ValidatorRegression> }
  | RoleRejection;

const parseRegressions = (value: unknown, check: string): RegressionsParse => {
  if (value === undefined) {
    return { kind: 'parsed', regressions: [] };
  }
  if (!Array.isArray(value)) {
    return rejectRole('malformed', `${check} regressions are not a list`);
  }
  const regressions: Array<ValidatorRegression> = [];
  for (const entry of value) {
    const parsed = parseValidatorRegression(entry);
    if (parsed.kind === 'rejected') {
      return parsed;
    }
    regressions.push(parsed.regression);
  }
  return { kind: 'parsed', regressions };
};

export const parseValidatorCheck = (value: unknown, check: string): ValidatorCheckParse => {
  if (!isPlainRecord(value)) {
    return rejectRole('malformed', `${check} is not an object`);
  }
  if (!hasOnlyKeys(value, CHECK_KEYS)) {
    return rejectRole('unknown_field', `${check} carries a field outside the contract`);
  }
  const passed = value[PASSED_KEY];
  const evidence = readProofRefs(value[EVIDENCE_KEY]);
  if (typeof passed !== 'boolean') {
    return rejectRole('malformed', `${check}.passed must be a boolean`);
  }
  if (evidence === undefined) {
    return rejectRole('malformed', `${check} needs concrete evidence`);
  }
  const inspection = parseValidatorInspection(value[INSPECTION_KEY], check);
  const regressions = parseRegressions(value[REGRESSIONS_KEY], check);
  if (inspection.kind === 'rejected') {
    return inspection;
  }
  return regressions.kind === 'rejected'
    ? regressions
    : {
        kind: 'parsed',
        check: { passed, evidence, regressions: regressions.regressions, inspection: inspection.inspection },
      };
};
