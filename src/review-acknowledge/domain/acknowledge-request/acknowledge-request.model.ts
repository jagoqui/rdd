export interface AcknowledgeRequest {
  readonly lineage: string;
  readonly target: string;
  readonly expectedRevision: string;
  readonly token: string;
}

export type AcknowledgeField = 'lineage' | 'target' | 'expected-revision' | 'token';

export type RawAcknowledgeRequest = { readonly [Field in keyof AcknowledgeRequest]?: string | undefined };

export type ParsedAcknowledgeRequest =
  | { readonly kind: 'valid'; readonly request: AcknowledgeRequest }
  | { readonly kind: 'invalid'; readonly field: AcknowledgeField };
