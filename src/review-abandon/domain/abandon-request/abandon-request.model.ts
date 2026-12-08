import type { ABANDON_REASONS } from '#review-abandon/domain/abandon-request/abandon-request.constants.ts';

export type AbandonReason = (typeof ABANDON_REASONS)[number];

export interface AbandonRequest {
  readonly lineage: string;
  readonly expectedRevision: string;
  readonly reason: AbandonReason;
  readonly actor: string;
  readonly maintainerAuthorization: string;
}

export type AbandonField = 'lineage' | 'expected-revision' | 'reason' | 'actor';

export type RawAbandonRequest = { readonly [Field in keyof AbandonRequest]?: string | undefined };

export type ParsedAbandonRequest =
  | { readonly kind: 'valid'; readonly request: AbandonRequest }
  | { readonly kind: 'invalid'; readonly field: AbandonField };
