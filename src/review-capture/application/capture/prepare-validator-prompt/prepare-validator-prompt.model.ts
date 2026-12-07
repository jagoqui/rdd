import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { ValidatorRequest } from '#review-capture/domain/validator/validator.model.ts';

export interface ValidatorPromptInput {
  readonly record: CaptureRecord;
  readonly fixTarget: CandidateTarget;
  readonly changedPaths: ReadonlyArray<string>;
  readonly requestHash: string;
}

export type PreparedValidatorPrompt =
  | { readonly kind: 'ready'; readonly prompt: string; readonly request: ValidatorRequest }
  | { readonly kind: 'refused'; readonly reason: CaptureRefusal };
