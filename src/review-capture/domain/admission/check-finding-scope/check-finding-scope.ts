import type { FindingScopeInput, Rejection } from '#review-capture/domain/admission/admission.model.ts';
import { findProofOffender } from '#review-capture/domain/admission/find-proof-offender/find-proof-offender.ts';
import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { resolveCandidateBasename } from '#review-capture/domain/admission/resolve-candidate-basename/resolve-candidate-basename.ts';

const SAFE_TOKEN = /^(?!.*\.\.)[A-Za-z0-9_.+-][A-Za-z0-9_./+-]{0,199}:[1-9][0-9]*$/;

export const checkFindingScope = ({
  findings,
  manifestPaths,
  isKnownPath,
}: FindingScopeInput): Rejection | undefined => {
  const frozen = new Set(manifestPaths);
  const resolveBasename = resolveCandidateBasename(manifestPaths);
  const seen = new Set<string>();
  for (const { id, location, proofRefs } of findings) {
    if (seen.has(id)) {
      return reject('ambiguous', `duplicate_finding_id: ${id}`);
    }
    seen.add(id);
    const resolved = frozen.has(location.path) ? location.path : resolveBasename(location.path);
    if (resolved === undefined || !frozen.has(resolved)) {
      return reject('out_of_scope', `finding_location_outside_candidate: ${id}`);
    }
    for (const proof of proofRefs) {
      const offender = findProofOffender(proof, isKnownPath, resolveBasename);
      if (offender !== undefined) {
        const token = SAFE_TOKEN.test(offender) ? ` ${offender}` : '';
        return reject('out_of_scope', `proof_path_out_of_scope: ${id}${token}`);
      }
    }
  }
  return undefined;
};
