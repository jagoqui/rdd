import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type {
  CaptureUpdate,
  RecordCapture,
  RecordCorrection,
} from '#review-capture/domain/capture-record/capture-record.model.ts';

export type ValidationOutcome =
  | { readonly kind: 'over_budget'; readonly correction: RecordCorrection }
  | {
      readonly kind: 'verdict';
      readonly outcome: 'passed' | 'failed';
      readonly role: AdmittedRoleValue;
      readonly correction: RecordCorrection;
    }
  | { readonly kind: 'inconclusive'; readonly attemptDigest: string };

export interface SettleValidationInput {
  readonly capture: RecordCapture;
  readonly outcome: ValidationOutcome;
  readonly acknowledgementToken: string;
}

export type ValidationSettlement =
  | { readonly kind: 'update'; readonly update: CaptureUpdate }
  | { readonly kind: 'unchanged' }
  | { readonly kind: 'exhausted' };
