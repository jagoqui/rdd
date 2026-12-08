export interface AbandonedRole {
  readonly role: string;
  readonly lens?: string;
  readonly order: number;
  readonly value: Record<string, unknown>;
}

export interface AbandonableState {
  readonly lineage: string;
  readonly status: string;
  readonly target: { readonly identity: string };
  readonly capture?: {
    readonly admittedRoles: ReadonlyArray<AbandonedRole>;
    readonly correction?: { readonly snapshot?: string };
  };
}

export interface AbandonableAuthority {
  readonly revision: string;
  readonly state: AbandonableState;
}
