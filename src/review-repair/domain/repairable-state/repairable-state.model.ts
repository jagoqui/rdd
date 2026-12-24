export interface RepairableRole {
  readonly role: string;
  readonly lens?: string;
  readonly order: number;
  readonly subjectHash: string;
  readonly artifactDigest: string;
  readonly resultHash: string;
  // Only the verdict a targeted validator admitted is read; the rest of the payload is never needed.
  readonly value: { readonly outcome?: unknown };
}

// The slice of a review record `repair` reads: structural, so the persisted state satisfies it without a mapping.
export interface RepairableState {
  readonly lineage: string;
  readonly status: string;
  readonly worktree: string;
  readonly capture?: {
    readonly admittedRoles: ReadonlyArray<RepairableRole>;
    readonly correction?: { readonly snapshot?: string };
  };
}

export interface InventoryRecord {
  readonly lineage: string;
  readonly revision: string;
  readonly state: RepairableState;
}

// A damaged, foreign or unreadable entry makes the inventory incomplete: no plan is derived from a partial view.
export type Inventory =
  { readonly kind: 'complete'; readonly records: ReadonlyArray<InventoryRecord> } | { readonly kind: 'incomplete' };
