import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';

export type CausalSupport = 'supported' | 'unsupported' | 'degraded';

export type CausalityOutcome =
  | {
      readonly kind: 'applied';
      readonly findings: ReadonlyArray<LensFinding>;
      readonly downgraded: ReadonlyArray<string>;
    }
  | Rejection;
