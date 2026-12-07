import { canonicalizeValidatorParts } from '#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts';
import { VALIDATOR_REQUEST_SCHEMA } from '#review-capture/domain/validator/validator.constants.ts';
import type { BuildValidatorRequestInput, ValidatorRequest } from '#review-capture/domain/validator/validator.model.ts';

export const buildValidatorRequest = ({
  policy,
  fixFindings,
  correctionPaths,
  correctionTargetIdentity,
  requestHash,
}: BuildValidatorRequestInput): ValidatorRequest => ({
  schema: VALIDATOR_REQUEST_SCHEMA,
  requestHash,
  policy,
  ...canonicalizeValidatorParts({ fixFindings, correctionPaths }),
  correctionTargetIdentity,
});
