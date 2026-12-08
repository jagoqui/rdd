import type { RejectionReason } from '#review-capture/domain/admission/admission.model.ts';
import type { CandidateContext } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';
import type { RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';

export type NonLensRole = Exclude<CaptureRole, 'lens'>;

export type RolePromptOutcome =
  | { readonly kind: 'ready'; readonly prompt: string; readonly bytes: number }
  | { readonly kind: 'over_budget'; readonly bytes: number };

export interface PromptAssembly {
  readonly instruction: string;
  readonly input: string;
  readonly schemaText: string;
  readonly budgetBytes: number;
}

export interface BuildLensPromptInput {
  readonly binding: RoleBinding;
  readonly lens: ReviewLens;
  readonly targetIdentity: string;
  readonly context: CandidateContext;
  readonly schemaText: string;
  readonly budgetBytes?: number;
}

export interface BuildRolePromptInput {
  readonly role: NonLensRole;
  readonly inputText: string;
  readonly evidenceText: string;
  readonly schemaText: string;
  readonly budgetBytes?: number;
}

export interface LensInputParts {
  readonly binding: RoleBinding;
  readonly lens: ReviewLens;
  readonly targetIdentity: string;
  readonly context: CandidateContext;
}

export type JsonObjectExtraction =
  | { readonly kind: 'extracted'; readonly value: Record<string, unknown> }
  | { readonly kind: 'rejected'; readonly reason: 'incomplete' | 'ambiguous' | 'oversized' };

export interface RoleRejection {
  readonly kind: 'rejected';
  readonly reason: RejectionReason;
  readonly detail: string;
}
