export interface InvalidatableState {
  readonly lineage: string;
  readonly status: string;
  readonly capture?: {
    readonly phaseEpoch: number;
    readonly admittedRoles: ReadonlyArray<unknown>;
    readonly fixFindingIds: ReadonlyArray<string>;
    readonly correction?: unknown;
    readonly validatorAttempts: ReadonlyArray<string>;
    readonly unachievable: ReadonlyArray<unknown>;
  };
}

export interface InvalidatableRecord {
  readonly revision: string;
  readonly state: InvalidatableState;
}
