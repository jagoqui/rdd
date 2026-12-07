import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { canonicalizeValidatorParts } from '#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts';
import { VALIDATOR_REQUEST_SCHEMA } from '#review-capture/domain/validator/validator.constants.ts';
import type { HashValidatorRequestInput } from '#review-capture/domain/validator/validator.model.ts';

export const hashValidatorRequest = ({
  binding,
  policy,
  fixFindings,
  correctionPaths,
  correctionTargetIdentity,
}: HashValidatorRequestInput): string =>
  hashRoleRequest(VALIDATOR_REQUEST_SCHEMA, {
    schema: VALIDATOR_REQUEST_SCHEMA,
    binding,
    policy,
    ...canonicalizeValidatorParts({ fixFindings, correctionPaths }),
    correctionTargetIdentity,
  });
