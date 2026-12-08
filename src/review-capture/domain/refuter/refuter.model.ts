import type { AdmittedRoleValue, RejectionReason } from '#review-capture/domain/admission/admission.model.ts';
import type { REFUTER_OUTCOMES } from '#review-capture/domain/refuter/refuter.constants.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export type RefuterOutcome = (typeof REFUTER_OUTCOMES)[number];

export interface RefuterClaim {
  readonly id: string;
  readonly proof: string;
  readonly claim: string;
}

export interface RefuterBinding {
  readonly lineage: string;
  readonly revision: string;
  readonly targetIdentity: string;
}

export interface RefuterRequest {
  readonly schema: string;
  readonly requestHash: string;
  readonly binding: RefuterBinding;
  readonly claims: ReadonlyArray<RefuterClaim>;
}

export interface BuildRefuterRequestInput {
  readonly binding: RefuterBinding;
  readonly claims: ReadonlyArray<RefuterClaim>;
}

export type BuildRefuterRequestResult =
  | { readonly kind: 'built'; readonly request: RefuterRequest }
  | { readonly kind: 'rejected'; readonly reason: 'no_claims' | 'invalid_claim' | 'duplicate_claim' };

export interface RefuterVerdict {
  readonly findingId: string;
  readonly outcome: RefuterOutcome;
  readonly proofRefs: ReadonlyArray<string>;
}

export interface AdmitRefuterInput {
  readonly raw: string;
  readonly request: RefuterRequest;
}

export type RefuterAdmission =
  | {
      readonly kind: 'admitted';
      readonly role: AdmittedRoleValue;
      readonly verdicts: ReadonlyArray<RefuterVerdict>;
    }
  | { readonly kind: 'rejected'; readonly reason: RejectionReason; readonly detail: string };

export type RefuterParse =
  | { readonly kind: 'parsed'; readonly verdicts: ReadonlyArray<RefuterVerdict> }
  | RoleRejection;

export type RefuterVerdictParse = { readonly kind: 'parsed'; readonly verdict: RefuterVerdict } | RoleRejection;
