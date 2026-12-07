import { toFixFindingWire } from '#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts';
import { canonicalJson } from '#review-capture/domain/role-prompt/canonical-json/canonical-json.ts';
import { renderSection } from '#review-capture/domain/role-prompt/render-section/render-section.ts';
import { END_SUFFIX } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import {
  CORRECTION_PATHS_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  FIX_FINDING_IDS_KEY,
  FIX_FINDINGS_KEY,
  POLICY_MARKER,
  REQUEST_HASH_KEY,
  SCHEMA_KEY,
  VALIDATION_REQUEST_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorRequest } from '#review-capture/domain/validator/validator.model.ts';

export const renderValidatorInput = (request: ValidatorRequest): string =>
  [
    renderSection(POLICY_MARKER, `${POLICY_MARKER}${END_SUFFIX}`, request.policy),
    canonicalJson({
      [VALIDATION_REQUEST_KEY]: {
        [SCHEMA_KEY]: request.schema,
        [REQUEST_HASH_KEY]: request.requestHash,
        [FIX_FINDING_IDS_KEY]: request.fixFindingIds,
        [FIX_FINDINGS_KEY]: request.fixFindings.map((finding) => toFixFindingWire(finding)),
        [CORRECTION_PATHS_KEY]: request.correctionPaths,
        [CORRECTION_TARGET_IDENTITY_KEY]: request.correctionTargetIdentity,
      },
    }),
  ].join('\n');
