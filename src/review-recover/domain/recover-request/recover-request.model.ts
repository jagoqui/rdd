import type { RecoverDisposition } from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';

interface RecoverTarget {
  readonly predecessorLineage: string;
  readonly successorLineage: string;
  readonly disposition: RecoverDisposition;
}

export interface PreflightRecoverRequest extends RecoverTarget {
  readonly mode: 'preflight';
}

export interface ExecuteRecoverRequest extends RecoverTarget {
  readonly mode: 'execute';
  readonly expectedPredecessorRevision: string;
  readonly actor: string;
  readonly reason: string;
  readonly maintainerAuthorization: string;
}

export type RecoverRequest = PreflightRecoverRequest | ExecuteRecoverRequest;

export type RecoverField =
  | 'predecessor-lineage'
  | 'successor-lineage'
  | 'disposition'
  | 'expected-predecessor-revision'
  | 'actor'
  | 'reason'
  | 'maintainer-authorization';

export interface RawRecoverRequest {
  readonly predecessorLineage?: string | undefined;
  readonly successorLineage?: string | undefined;
  readonly disposition?: string | undefined;
  readonly expectedPredecessorRevision?: string | undefined;
  readonly actor?: string | undefined;
  readonly reason?: string | undefined;
  readonly maintainerAuthorization?: string | undefined;
  readonly preflight?: string | undefined;
}

export type ParsedRecoverRequest =
  | { readonly kind: 'valid'; readonly request: RecoverRequest }
  | { readonly kind: 'invalid'; readonly field: RecoverField };
