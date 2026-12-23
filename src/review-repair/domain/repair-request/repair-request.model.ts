export interface ExecuteRepairRequest {
  readonly mode: 'execute';
  readonly lineage: string;
  readonly actor: string;
  readonly reason: string;
  readonly planDigest: string;
  readonly inventoryRevision: string;
  readonly maintainerAuthorization: string;
}

export interface PreflightRepairRequest {
  readonly mode: 'preflight';
  readonly lineage: string;
}

export type RepairRequest = PreflightRepairRequest | ExecuteRepairRequest;

export type RepairField =
  'lineage' | 'actor' | 'reason' | 'plan-digest' | 'inventory-revision' | 'maintainer-authorization';

export interface RawRepairRequest {
  readonly lineage?: string | undefined;
  readonly actor?: string | undefined;
  readonly reason?: string | undefined;
  readonly planDigest?: string | undefined;
  readonly inventoryRevision?: string | undefined;
  readonly maintainerAuthorization?: string | undefined;
  readonly preflight?: string | undefined;
}

export type ParsedRepairRequest =
  | { readonly kind: 'valid'; readonly request: RepairRequest }
  | { readonly kind: 'invalid'; readonly field: RepairField };
