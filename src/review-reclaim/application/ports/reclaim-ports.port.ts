import type { ResidueEntry } from '#review-reclaim/domain/judge-residue/judge-residue.model.ts';
import type { ReclaimRequest } from '#review-reclaim/domain/reclaim-request/reclaim-request.model.ts';

// The same `v2/LOCK` every store writer takes; declared here because a capability never imports another's port.
export interface ReclaimLock {
  readonly withLock: <T>(operation: () => Promise<T>) => Promise<T>;
}

export interface ResidueStore {
  // `undefined` when no lineage directory exists.
  readonly inspect: (lineage: string) => Promise<ReadonlyArray<ResidueEntry> | undefined>;
  // Preserves every entry under a new quarantine directory and returns its path; nothing is ever deleted unrecorded.
  readonly quarantine: (
    request: ReclaimRequest,
    residue: ReadonlyArray<string>,
    reclaimedAt: string,
  ) => Promise<string>;
}

export interface ReclaimClock {
  readonly now: () => Date;
}

export interface ReclaimPorts {
  readonly lock: ReclaimLock;
  readonly residue: ResidueStore;
  readonly clock: ReclaimClock;
}
