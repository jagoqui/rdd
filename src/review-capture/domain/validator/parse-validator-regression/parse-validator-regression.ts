import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';
import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import {
  CLAIM_KEY,
  ID_KEY,
  LOCATION_KEY,
  PROOF_REFS_KEY,
  REGRESSION_KEYS,
  REGRESSION_LOCATION_PATTERN,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorRegressionParse } from '#review-capture/domain/validator/validator.model.ts';

export const parseValidatorRegression = (value: unknown): ValidatorRegressionParse => {
  if (!isPlainRecord(value)) {
    return rejectRole('malformed', 'a regression is not an object');
  }
  if (!hasOnlyKeys(value, REGRESSION_KEYS)) {
    return rejectRole('unknown_field', 'a regression carries a field outside the contract');
  }
  const { [ID_KEY]: id, [LOCATION_KEY]: location, [CLAIM_KEY]: claim } = value;
  const proofRefs = readProofRefs(value[PROOF_REFS_KEY]);
  if (id !== undefined && typeof id !== 'string') {
    return rejectRole('malformed', 'a regression id is not text');
  }
  if (typeof location !== 'string' || !REGRESSION_LOCATION_PATTERN.test(location)) {
    return rejectRole('malformed', 'a regression location must be path:line or path:start-end');
  }
  if (typeof claim !== 'string' || claim.trim() === '' || proofRefs === undefined) {
    return rejectRole('malformed', 'a regression needs a claim and concrete proof_refs');
  }
  return {
    kind: 'parsed',
    regression: { ...(id === undefined ? {} : { id }), location, claim: claim.trim(), proofRefs },
  };
};
