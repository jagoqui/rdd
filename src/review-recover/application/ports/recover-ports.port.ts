import type {
  RecoverableState,
  RecoverTarget,
  SuccessorRequest,
} from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';
import type {
  UntrackedDeclaration,
  UntrackedInventoryView,
} from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface RecoverTargetRequest {
  readonly baseRef?: string;
  readonly committedOnly: boolean;
  readonly workspaceOverlay?: boolean;
  readonly projection?: 'workspace' | 'staged';
  readonly untracked?: UntrackedDeclaration;
}

export type RecoverResolution =
  | { readonly kind: 'resolved'; readonly candidate: RecoverTarget }
  | { readonly kind: 'refused'; readonly reason: string; readonly untracked?: UntrackedInventoryView };

export interface RecoverCandidates {
  readonly resolve: (request: RecoverTargetRequest) => Promise<RecoverResolution>;
}

export interface RecoverRecord {
  readonly revision: string;
  readonly state: RecoverableState & { readonly recovery?: RecoveredProvenance };
}

export interface RecoveredProvenance {
  readonly predecessorLineage: string;
  readonly predecessorRevision: string;
  readonly disposition: string;
  readonly authorizationSha256: string;
  readonly recoveredAt: string;
}

// The record a successor was stored as: enough to answer, never the predecessor's run.
export interface SuccessorRecord {
  readonly revision: string;
  readonly state: RecoverableState & { readonly recovery?: RecoveredProvenance };
}

export type SuccessorResult =
  | { readonly kind: 'created' | 'replayed'; readonly record: SuccessorRecord }
  | { readonly kind: 'occupied'; readonly lineage: string }
  | { readonly kind: 'predecessor_missing' }
  | { readonly kind: 'predecessor_stale'; readonly revision: string }
  | { readonly kind: 'already_recovered'; readonly lineage: string };

export interface RecoverStore {
  readonly read: (lineage: string) => Promise<RecoverRecord | undefined>;
  readonly createSuccessor: (
    request: SuccessorRequest,
    expectedPredecessorRevision: string,
  ) => Promise<SuccessorResult>;
}

export interface RecoverLines {
  readonly count: (target: { readonly baseTree: string; readonly candidateTree: string }) => Promise<number>;
}

export interface RecoverBudget {
  readonly forLines: (changedLines: number) => number;
}

export interface RecoverClock {
  readonly now: () => Date;
}

export interface RecoverPorts {
  readonly repository: string;
  readonly store: RecoverStore;
  readonly candidates: RecoverCandidates;
  readonly lines: RecoverLines;
  readonly budget: RecoverBudget;
  readonly clock: RecoverClock;
}
