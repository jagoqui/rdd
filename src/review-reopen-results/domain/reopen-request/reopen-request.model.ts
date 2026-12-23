import type { REOPEN_LENSES } from '#review-reopen-results/domain/reopen-request/reopen-request.constants.ts';

export type ReopenLens = (typeof REOPEN_LENSES)[number];

export interface ReopenRequest {
  readonly lineage: string;
  readonly expectedRevision: string;
  readonly target: string;
  readonly reason: string;
  readonly actor: string;
  readonly quarantineLenses: ReadonlyArray<ReopenLens>;
  readonly prepare: boolean;
  readonly maintainerAuthorization: string;
}

export type ReopenField =
  'lineage' | 'expected-revision' | 'target' | 'reason' | 'actor' | 'quarantine-lens' | 'maintainer-authorization';

export interface RawReopenRequest {
  readonly lineage?: string | undefined;
  readonly expectedRevision?: string | undefined;
  readonly target?: string | undefined;
  readonly reason?: string | undefined;
  readonly actor?: string | undefined;
  readonly quarantineLens?: string | undefined;
  readonly prepare?: string | undefined;
  readonly maintainerAuthorization?: string | undefined;
}

export type ParsedReopenRequest =
  | { readonly kind: 'valid'; readonly request: ReopenRequest }
  | { readonly kind: 'invalid'; readonly field: ReopenField };
