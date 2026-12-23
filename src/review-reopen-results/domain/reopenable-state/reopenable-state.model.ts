export interface ReopenedRole {
  readonly role: string;
  readonly lens?: string;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
}

// Payload-free: the removed bytes are never replayable, only their hashes survive.
export interface ReopenAudit {
  readonly reason: string;
  readonly actor: string;
  readonly previousRevision: string;
  readonly quarantineLenses: ReadonlyArray<string>;
  readonly removed: ReadonlyArray<ReopenedRole>;
  readonly reopenedAt: string;
}

export interface ReopenableCapture {
  readonly phaseEpoch: number;
  readonly admittedRoles: ReadonlyArray<ReopenedRole>;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly correction?: {
    readonly snapshot?: string;
    readonly actualLines?: number;
    readonly fixDeltaHash?: string;
  };
  readonly validatorAttempts: ReadonlyArray<string>;
}

export interface ReopenableState {
  readonly lineage: string;
  readonly status: string;
  readonly worktree: string;
  readonly target: { readonly identity: string };
  readonly lenses: ReadonlyArray<string>;
  readonly capture?: ReopenableCapture;
  readonly resultReopens?: ReadonlyArray<ReopenAudit>;
}

export interface ReopenableRecord<S extends ReopenableState> {
  readonly revision: string;
  readonly state: S;
}
