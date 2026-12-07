import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { extractSingleJsonObject } from '#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import { decideValidatorOutcome } from '#review-capture/domain/validator/decide-validator-outcome/decide-validator-outcome.ts';
import { parseValidatorResult } from '#review-capture/domain/validator/parse-validator-result/parse-validator-result.ts';
import { VALIDATOR_RESULT_HASH_DOMAIN } from '#review-capture/domain/validator/validator.constants.ts';
import type {
  AdmitValidatorInput,
  ValidatorAdmission,
  ValidatorVerdict,
} from '#review-capture/domain/validator/validator.model.ts';

const inconclusiveReason = ({ originalCriteria, correctionRegression }: ValidatorVerdict): string =>
  [originalCriteria, correctionRegression]
    .map(({ inspection }) => inspection.reason)
    .find((reason) => reason !== undefined) ?? 'the frozen evidence could not be read';

export const admitValidatorResult = ({ raw, request }: AdmitValidatorInput): ValidatorAdmission => {
  const extraction = extractSingleJsonObject(raw);
  if (extraction.kind === 'rejected') {
    return rejectRole(extraction.reason, `the validator output is ${extraction.reason}`);
  }
  const parsed = parseValidatorResult(extraction.value, request);
  if (parsed.kind === 'rejected') {
    return parsed;
  }
  const { verdict } = parsed;
  const outcome = decideValidatorOutcome(verdict.originalCriteria, verdict.correctionRegression);
  if (outcome === 'inconclusive') {
    return { kind: 'inconclusive', attemptDigest: digestText(raw), reason: inconclusiveReason(verdict) };
  }
  const value = {
    requestHash: request.requestHash,
    correctionTargetIdentity: request.correctionTargetIdentity,
    outcome,
    ...verdict,
  };
  return {
    kind: 'verdict',
    outcome,
    verdict,
    role: {
      role: 'validator',
      order: 0,
      subjectHash: request.requestHash,
      artifactDigest: digestText(raw),
      resultHash: hashRoleRequest(VALIDATOR_RESULT_HASH_DOMAIN, value),
      value,
    },
  };
};
