import type { AbandonField } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import type { AbandonedWire } from '#review-abandon/domain/abandoned-wire/abandoned-wire.model.ts';

export type AbandonRefusalReason = 'request_invalid' | 'authority_absent' | 'revision_stale' | 'authorization_mismatch';

export type AbandonOutcome =
  | { readonly kind: 'abandoned'; readonly wire: AbandonedWire }
  | {
      readonly kind: 'refused';
      readonly reason: AbandonRefusalReason;
      readonly field?: AbandonField;
      readonly binding?: string;
    };
