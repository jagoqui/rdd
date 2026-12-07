import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';
import { parseValidatorCheck } from '#review-capture/domain/validator/parse-validator-check/parse-validator-check.ts';
import { parseValidatorFollowUp } from '#review-capture/domain/validator/parse-validator-follow-up/parse-validator-follow-up.ts';
import {
  CORRECTION_REGRESSION_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  FOLLOW_UPS_KEY,
  ORIGINAL_CRITERIA_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type {
  ValidatorFollowUp,
  ValidatorParse,
  ValidatorRequest,
} from '#review-capture/domain/validator/validator.model.ts';

type FollowUpsParse = { readonly kind: 'parsed'; readonly followUps: ReadonlyArray<ValidatorFollowUp> } | RoleRejection;

const parseFollowUps = (value: unknown): FollowUpsParse => {
  if (!Array.isArray(value)) {
    return rejectRole('malformed', 'follow_ups must be an explicit array');
  }
  const followUps: Array<ValidatorFollowUp> = [];
  for (const entry of value) {
    const parsed = parseValidatorFollowUp(entry);
    if (parsed.kind === 'rejected') {
      return parsed;
    }
    followUps.push(parsed.followUp);
  }
  return { kind: 'parsed', followUps };
};

const checkBinding = (value: Record<string, unknown>, request: ValidatorRequest): ValidatorParse | undefined => {
  const hash = value[TARGETED_VALIDATION_REQUEST_HASH_KEY];
  const identity = value[CORRECTION_TARGET_IDENTITY_KEY];
  if (typeof hash !== 'string' || typeof identity !== 'string') {
    return rejectRole('malformed', 'the validator result must echo both request bindings');
  }
  return hash === request.requestHash && identity === request.correctionTargetIdentity
    ? undefined
    : rejectRole('binding_mismatch', 'the validator result does not echo the issued request bindings');
};

export const parseValidatorResult = (value: Record<string, unknown>, request: ValidatorRequest): ValidatorParse => {
  const unbound = checkBinding(value, request);
  if (unbound !== undefined) {
    return unbound;
  }
  const originalCriteria = parseValidatorCheck(value[ORIGINAL_CRITERIA_KEY], ORIGINAL_CRITERIA_KEY);
  const correctionRegression = parseValidatorCheck(value[CORRECTION_REGRESSION_KEY], CORRECTION_REGRESSION_KEY);
  const followUps = parseFollowUps(value[FOLLOW_UPS_KEY]);
  if (originalCriteria.kind === 'rejected') {
    return originalCriteria;
  }
  if (correctionRegression.kind === 'rejected') {
    return correctionRegression;
  }
  if (followUps.kind === 'rejected') {
    return followUps;
  }
  const { passed, regressions, inspection } = correctionRegression.check;
  if (!(passed || inspection.unavailable || regressions.length > 0)) {
    return rejectRole('malformed', 'a failed correction_regression must name its regressions');
  }
  return {
    kind: 'parsed',
    verdict: {
      originalCriteria: originalCriteria.check,
      correctionRegression: correctionRegression.check,
      followUps: followUps.followUps,
    },
  };
};
