import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';
import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import {
  FOLLOW_UP_KEYS,
  OBSERVATION_KEY,
  PROOF_REFS_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorFollowUpParse } from '#review-capture/domain/validator/validator.model.ts';

export const parseValidatorFollowUp = (value: unknown): ValidatorFollowUpParse => {
  if (!isPlainRecord(value)) {
    return rejectRole('malformed', 'a follow-up is not an object');
  }
  if (!hasOnlyKeys(value, FOLLOW_UP_KEYS)) {
    return rejectRole('unknown_field', 'a follow-up carries a field outside the contract');
  }
  const observation = value[OBSERVATION_KEY];
  const proofRefs = readProofRefs(value[PROOF_REFS_KEY]);
  if (typeof observation !== 'string' || observation.trim() === '' || proofRefs === undefined) {
    return rejectRole('malformed', 'a follow-up needs an observation and concrete proof_refs');
  }
  return { kind: 'parsed', followUp: { observation: observation.trim(), proofRefs } };
};
