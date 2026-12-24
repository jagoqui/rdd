import type { RetainedVerdict } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import type { Inventory } from '#review-repair/domain/repairable-state/repairable-state.model.ts';

// The same `v2/LOCK` every store writer takes; declared here because a capability never imports another's port.
export interface RepairLock {
  readonly withLock: <T>(operation: () => Promise<T>) => Promise<T>;
}

export interface RepairInventory {
  readonly read: () => Promise<Inventory>;
}

export interface QuarantineRequest {
  readonly lineage: string;
  readonly planDigest: string;
  readonly inventoryRevision: string;
  readonly anomalyClass: string;
  readonly actor: string;
  readonly reason: string;
  readonly authorizationSha256: string;
  readonly repairedAt: string;
  readonly verdict: RetainedVerdict;
}

export type QuarantineOutcome = { readonly kind: 'moved'; readonly path: string } | { readonly kind: 'unsupported' };

export interface RepairProof {
  readonly path: string;
  readonly authorizationSha256: string;
  readonly inventoryRevision: string;
  readonly verdict: RetainedVerdict;
}

export interface RepairQuarantine {
  // Preserves the lineage directory under a new quarantine directory; nothing is ever deleted unrecorded.
  readonly move: (request: QuarantineRequest) => Promise<QuarantineOutcome>;
  // A committed proof for this exact plan: how an exact repeat converges after the lineage is gone.
  readonly findCommitted: (lineage: string, planDigest: string) => Promise<RepairProof | undefined>;
}

export interface RepairClock {
  readonly now: () => Date;
}

export interface RepairPorts {
  readonly repository: string;
  readonly lock: RepairLock;
  readonly inventory: RepairInventory;
  readonly quarantine: RepairQuarantine;
  readonly clock: RepairClock;
}
