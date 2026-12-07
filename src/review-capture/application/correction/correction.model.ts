import type { CorrectionFreezer } from '#review-capture/application/ports/correction-freezer.port.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { CorrectionEvaluation } from '#review-capture/domain/correction/correction.model.ts';

export interface SettleCorrectionPorts {
  readonly freezer: CorrectionFreezer;
}

export interface SettleCorrectionInput {
  readonly previousTarget: CandidateTarget;
  readonly originalPaths: ReadonlyArray<string>;
  readonly budget: number;
  readonly proposedLines: number;
  readonly fixFindingIds: ReadonlyArray<string>;
}

export type DecidedCorrection = Exclude<CorrectionEvaluation, { readonly outcome: 'empty_correction' }>;

export type SettledCorrection =
  | {
      readonly kind: 'settled';
      readonly nextStatus: 'validating' | 'escalated';
      readonly evaluation: DecidedCorrection;
      readonly actualLines: number;
      readonly fixTarget: CandidateTarget;
      readonly changedPaths: ReadonlyArray<string>;
      readonly fixDeltaHash: string;
    }
  | { readonly kind: 'empty_correction' }
  | { readonly kind: 'unavailable'; readonly reason: string };
