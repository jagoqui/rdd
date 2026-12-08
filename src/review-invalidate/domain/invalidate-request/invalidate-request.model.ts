export interface InvalidateRequest {
  readonly lineage: string;
  readonly expectedRevision: string;
  readonly reason: string;
}

export type InvalidateField = 'lineage' | 'expected-revision' | 'reason';

export type RawInvalidateRequest = { readonly [Field in keyof InvalidateRequest]?: string | undefined };

export type ParsedInvalidateRequest =
  | { readonly kind: 'valid'; readonly request: InvalidateRequest }
  | { readonly kind: 'invalid'; readonly field: InvalidateField };
