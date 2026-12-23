import type { ReopenedRole } from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

export type ReopenJudgement =
  | { readonly kind: 'refused'; readonly reason: 'target_mismatch' | 'state_ineligible' | 'lens_not_admitted' }
  | { readonly kind: 'judged'; readonly removed: ReadonlyArray<ReopenedRole> };

export interface ReopenSeal {
  readonly previousRevision: string;
  readonly reason: string;
  readonly actor: string;
  readonly quarantineLenses: ReadonlyArray<string>;
  readonly removed: ReadonlyArray<ReopenedRole>;
  readonly reopenedAt: string;
}
