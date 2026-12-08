import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import {
  CORRECTION_REGRESSION_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  EVIDENCE_KEY,
  FOLLOW_UPS_KEY,
  ORIGINAL_CRITERIA_KEY,
  PASSED_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import type { ValidatorRequest } from '#review-capture/domain/validator/validator.model.ts';

export const REQUEST_HASH = `sha256:${'d'.repeat(64)}`;
export const CORRECTION_TARGET = `sha256:${'e'.repeat(64)}`;

export const createValidatorRequest = (overrides: Partial<ValidatorRequest> = {}): ValidatorRequest => ({
  schema: 'rdd.review-validator-request/v1',
  requestHash: REQUEST_HASH,
  policy: 'keep functions short',
  fixFindingIds: ['R3-001'],
  fixFindings: [createFixFinding()],
  correctionPaths: ['src/a.ts'],
  correctionTargetIdentity: CORRECTION_TARGET,
  ...overrides,
});

export const createValidatorResult = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  [TARGETED_VALIDATION_REQUEST_HASH_KEY]: REQUEST_HASH,
  [CORRECTION_TARGET_IDENTITY_KEY]: CORRECTION_TARGET,
  [ORIGINAL_CRITERIA_KEY]: { [PASSED_KEY]: true, [EVIDENCE_KEY]: ['src/a.ts:12 now holds the invariant'] },
  [CORRECTION_REGRESSION_KEY]: { [PASSED_KEY]: true, [EVIDENCE_KEY]: ['no other caller changed behavior'] },
  [FOLLOW_UPS_KEY]: [],
  ...overrides,
});
