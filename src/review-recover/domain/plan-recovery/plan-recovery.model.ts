import type {
  RecoverableState,
  RecoverDisposition,
  RecoverTarget,
} from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';

export type RecoveryRefusal = 'lineage_not_recoverable' | 'recovery_scope_unchanged';

export type RecoveryJudgement =
  { readonly kind: 'eligible' } | { readonly kind: 'refused'; readonly reason: RecoveryRefusal };

export interface SuccessorInput {
  readonly predecessor: RecoverableState;
  readonly predecessorRevision: string;
  readonly successorLineage: string;
  readonly disposition: RecoverDisposition;
  readonly target: RecoverTarget;
  readonly changedLines: number;
  readonly correctionBudget: number;
  readonly actor: string;
  readonly reason: string;
  readonly authorizationSha256: string;
  readonly recoveredAt: string;
}
