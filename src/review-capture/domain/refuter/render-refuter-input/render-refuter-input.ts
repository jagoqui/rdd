import {
  AUTHORITY_REVISION_KEY,
  CLAIM_KEY,
  CLAIMS_KEY,
  FINDING_ID_KEY,
  PROOF_KEY,
  REQUEST_HASH_KEY,
  SCHEMA_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import type { RefuterRequest } from '#review-capture/domain/refuter/refuter.model.ts';
import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';
import { LINEAGE_ID_KEY, TARGET_IDENTITY_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

export const renderRefuterInput = ({ schema, requestHash, binding, claims }: RefuterRequest): string =>
  canonicalJson({
    [SCHEMA_KEY]: schema,
    [REQUEST_HASH_KEY]: requestHash,
    [LINEAGE_ID_KEY]: binding.lineage,
    [AUTHORITY_REVISION_KEY]: binding.revision,
    [TARGET_IDENTITY_KEY]: binding.targetIdentity,
    [CLAIMS_KEY]: claims.map(({ id, proof, claim }) => ({
      [FINDING_ID_KEY]: id,
      [PROOF_KEY]: proof,
      [CLAIM_KEY]: claim,
    })),
  });
