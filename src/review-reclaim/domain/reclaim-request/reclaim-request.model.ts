export interface ReclaimRequest {
  readonly lineage: string;
  readonly reason: string;
  readonly actor: string;
}

export type ReclaimField = keyof ReclaimRequest;

export type RawReclaimRequest = { readonly [Field in ReclaimField]?: string | undefined };

export type ParsedReclaimRequest =
  | { readonly kind: 'valid'; readonly request: ReclaimRequest }
  | { readonly kind: 'invalid'; readonly field: ReclaimField };
