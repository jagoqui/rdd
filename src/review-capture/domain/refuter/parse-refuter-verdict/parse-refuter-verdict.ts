import {
  FINDING_ID_KEY,
  OUTCOME_KEY,
  PROOF_REFS_KEY,
  REFUTER_OUTCOMES,
  REFUTER_VERDICT_KEYS,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import type { RefuterVerdictParse } from '#review-capture/domain/refuter/refuter.model.ts';
import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';
import { readProofRefs } from '#review-capture/domain/role-prompt/read-proof-refs/read-proof-refs.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';

export const parseRefuterVerdict = (value: unknown): RefuterVerdictParse => {
  if (!isPlainRecord(value)) {
    return rejectRole('malformed', 'a refuter result is not an object');
  }
  if (!hasOnlyKeys(value, REFUTER_VERDICT_KEYS)) {
    return rejectRole('unknown_field', 'a refuter result carries a field outside the contract');
  }
  const findingId = value[FINDING_ID_KEY];
  const outcome = REFUTER_OUTCOMES.find((candidate) => candidate === value[OUTCOME_KEY]);
  const proofRefs = readProofRefs(value[PROOF_REFS_KEY]);
  if (typeof findingId !== 'string' || findingId.trim() === '') {
    return rejectRole('malformed', 'a refuter result has no finding_id');
  }
  if (outcome === undefined) {
    return rejectRole('malformed', `refuter result ${findingId.trim()} has an unsupported outcome`);
  }
  if (proofRefs === undefined) {
    return rejectRole('malformed', `refuter result ${findingId.trim()} needs concrete proof_refs`);
  }
  return { kind: 'parsed', verdict: { findingId: findingId.trim(), outcome, proofRefs } };
};
