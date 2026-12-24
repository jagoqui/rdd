import type { RecoverDisposition } from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';

export interface RecoveryBindingSubject {
  readonly repository: string;
  readonly predecessorLineage: string;
  readonly predecessorRevision: string;
  readonly successorLineage: string;
  readonly disposition: RecoverDisposition;
  readonly targetIdentity: string;
}

export interface RecoverySigner {
  readonly actor: string;
  readonly reason: string;
}
