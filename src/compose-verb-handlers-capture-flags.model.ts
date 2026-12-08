import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export type CaptureVerbName =
  | 'capture-result'
  | 'capture-refuter'
  | 'capture-correction-plan'
  | 'capture-validation'
  | 'capture-unachievable';

export interface InvalidFlag {
  readonly kind: 'invalid';
  readonly code: 'flag_value_missing' | 'flag_value_invalid' | 'invalid_lineage_id';
  readonly flag: string;
}

export type Parsed<Value> = { readonly kind: 'parsed'; readonly value: Value } | InvalidFlag;

export interface BindingFlags {
  readonly lineage: string;
  readonly target: string;
  readonly revision: string;
}

export interface SlotFlags extends BindingFlags {
  readonly lens: ReviewLens;
  readonly order: number;
  readonly subjectHash: string;
}

export interface HashFlags extends BindingFlags {
  readonly requestHash: string;
}

export interface PlanFlags extends HashFlags {
  readonly correctionLines: number;
}

export interface DeclarationFlags extends SlotFlags {
  readonly reason: string;
  readonly detail?: string;
}
