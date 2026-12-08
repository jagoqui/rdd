import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';

export interface CorrectionFreezeInput {
  readonly previousTarget: CandidateTarget;
}

export type CorrectionFreezeOutcome =
  | {
      readonly kind: 'frozen';
      readonly target: CandidateTarget;
      readonly changedPaths: ReadonlyArray<string>;
      readonly changedLines: number;
    }
  | { readonly kind: 'unavailable'; readonly reason: string };

export interface CorrectionFreezer {
  readonly freeze: (input: CorrectionFreezeInput) => Promise<CorrectionFreezeOutcome>;
}
