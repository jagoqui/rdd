import type { AdmittedRoleValue, RejectionReason } from '#review-capture/domain/admission/admission.model.ts';
import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export type ValidatorOutcome = 'passed' | 'failed' | 'inconclusive';

export interface ValidatorRequest {
  readonly schema: string;
  readonly requestHash: string;
  readonly policy: string;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly fixFindings: ReadonlyArray<FixFinding>;
  readonly correctionPaths: ReadonlyArray<string>;
  readonly correctionTargetIdentity: string;
}

export interface ValidatorRequestParts {
  readonly policy: string;
  readonly fixFindings: ReadonlyArray<FixFinding>;
  readonly correctionPaths: ReadonlyArray<string>;
  readonly correctionTargetIdentity: string;
}

export interface BuildValidatorRequestInput extends ValidatorRequestParts {
  readonly requestHash: string;
}

export interface ValidatorBinding {
  readonly lineage: string;
  readonly revision: string;
  readonly targetIdentity: string;
}

export interface HashValidatorRequestInput extends ValidatorRequestParts {
  readonly binding: ValidatorBinding;
}

export interface CanonicalValidatorParts {
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly fixFindings: ReadonlyArray<FixFinding>;
  readonly correctionPaths: ReadonlyArray<string>;
}

export interface ValidatorInspection {
  readonly unavailable: boolean;
  readonly reason?: string;
}

export interface ValidatorRegression {
  readonly id?: string;
  readonly location: string;
  readonly claim: string;
  readonly proofRefs: ReadonlyArray<string>;
}

export interface ValidatorCheck {
  readonly passed: boolean;
  readonly evidence: ReadonlyArray<string>;
  readonly regressions: ReadonlyArray<ValidatorRegression>;
  readonly inspection: ValidatorInspection;
}

export interface ValidatorFollowUp {
  readonly observation: string;
  readonly proofRefs: ReadonlyArray<string>;
}

export interface ValidatorVerdict {
  readonly originalCriteria: ValidatorCheck;
  readonly correctionRegression: ValidatorCheck;
  readonly followUps: ReadonlyArray<ValidatorFollowUp>;
}

export type ValidatorParse = { readonly kind: 'parsed'; readonly verdict: ValidatorVerdict } | RoleRejection;
export type ValidatorCheckParse = { readonly kind: 'parsed'; readonly check: ValidatorCheck } | RoleRejection;
export type ValidatorInspectionParse =
  | { readonly kind: 'parsed'; readonly inspection: ValidatorInspection }
  | RoleRejection;
export type ValidatorRegressionParse =
  | { readonly kind: 'parsed'; readonly regression: ValidatorRegression }
  | RoleRejection;
export type ValidatorFollowUpParse = { readonly kind: 'parsed'; readonly followUp: ValidatorFollowUp } | RoleRejection;

export interface AdmitValidatorInput {
  readonly raw: string;
  readonly request: ValidatorRequest;
}

export type ValidatorAdmission =
  | {
      readonly kind: 'verdict';
      readonly outcome: 'passed' | 'failed';
      readonly verdict: ValidatorVerdict;
      readonly role: AdmittedRoleValue;
    }
  | { readonly kind: 'inconclusive'; readonly attemptDigest: string; readonly reason: string }
  | { readonly kind: 'rejected'; readonly reason: RejectionReason; readonly detail: string };
