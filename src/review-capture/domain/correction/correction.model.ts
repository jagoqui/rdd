import type { CORRECTION_OUTCOMES } from '#review-capture/domain/correction/correction.constants.ts';

export type CorrectionOutcome = (typeof CORRECTION_OUTCOMES)[number];

export interface LineCount {
  readonly additions: number;
  readonly deletions: number;
}

export interface CorrectionInput {
  readonly budget: number;
  readonly proposedLines: number;
  readonly actualChangedLines: number;
  readonly originalPaths: ReadonlyArray<string>;
  readonly correctedPaths: ReadonlyArray<string>;
}

export type CorrectionEvaluation =
  | { readonly outcome: 'within_budget'; readonly actualLines: number }
  | { readonly outcome: 'over_budget'; readonly actualLines: number; readonly budget: number }
  | { readonly outcome: 'out_of_scope'; readonly outsidePaths: ReadonlyArray<string> }
  | { readonly outcome: 'empty_correction' };

export interface FixDeltaInput {
  readonly identity: string;
  readonly paths: ReadonlyArray<string>;
  readonly fixFindingIds: ReadonlyArray<string>;
}
