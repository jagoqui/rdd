import { REFUTER_REQUEST_SCHEMA } from '#review-capture/domain/refuter/refuter.constants.ts';
import type {
  BuildRefuterRequestInput,
  BuildRefuterRequestResult,
  RefuterClaim,
} from '#review-capture/domain/refuter/refuter.model.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { isConcreteEvidence } from '#review-capture/domain/role-prompt/is-concrete-evidence/is-concrete-evidence.ts';

const trimClaim = ({ id, proof, claim }: RefuterClaim): RefuterClaim => ({
  id: id.trim(),
  proof: proof.trim(),
  claim: claim.trim(),
});

const isValidClaim = ({ id, proof, claim }: RefuterClaim): boolean =>
  id !== '' && claim !== '' && isConcreteEvidence(proof);

const byFindingId = (left: RefuterClaim, right: RefuterClaim): number => (left.id < right.id ? -1 : 1);

export const buildRefuterRequest = ({ binding, claims }: BuildRefuterRequestInput): BuildRefuterRequestResult => {
  if (claims.length === 0) {
    return { kind: 'rejected', reason: 'no_claims' };
  }
  const trimmed = claims.map((claim) => trimClaim(claim));
  if (!trimmed.every((claim) => isValidClaim(claim))) {
    return { kind: 'rejected', reason: 'invalid_claim' };
  }
  if (new Set(trimmed.map(({ id }) => id)).size !== trimmed.length) {
    return { kind: 'rejected', reason: 'duplicate_claim' };
  }
  const sorted = trimmed.sort(byFindingId);
  const requestHash = hashRoleRequest(REFUTER_REQUEST_SCHEMA, {
    schema: REFUTER_REQUEST_SCHEMA,
    binding,
    claims: sorted,
  });
  return { kind: 'built', request: { schema: REFUTER_REQUEST_SCHEMA, requestHash, binding, claims: sorted } };
};
