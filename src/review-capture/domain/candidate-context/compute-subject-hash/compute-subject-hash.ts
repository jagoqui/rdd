import {
  BASE_TREE_KEY,
  CANDIDATE_TREE_KEY,
  DIFF_DIGEST_KEY,
  HASH_DOMAINS,
  MANIFEST_DIGEST_KEY,
  SCHEMA_KEY,
  SUBJECT_SCHEMA,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import type { SubjectInputs } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { toManifestWire } from '#review-capture/domain/role-prompt/to-manifest-wire/to-manifest-wire.ts';

export const computeSubjectHash = ({ target, manifest, rawPatch }: SubjectInputs): string =>
  hashRoleRequest(HASH_DOMAINS.subject, {
    [SCHEMA_KEY]: SUBJECT_SCHEMA,
    [TARGET_IDENTITY_KEY]: target.identity,
    [BASE_TREE_KEY]: target.baseTree,
    [CANDIDATE_TREE_KEY]: target.candidateTree,
    [MANIFEST_DIGEST_KEY]: hashRoleRequest(
      HASH_DOMAINS.manifest,
      manifest.map((entry) => toManifestWire(entry)),
    ),
    [DIFF_DIGEST_KEY]: digestText(`${HASH_DOMAINS.diff}\0${rawPatch}`),
  });
