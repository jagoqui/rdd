import type { InvalidateField } from '#review-invalidate/domain/invalidate-request/invalidate-request.model.ts';
import type { InvalidatedWire } from '#review-invalidate/domain/invalidated-wire/invalidated-wire.model.ts';

export type InvalidateRefusalReason =
  | 'rdd_disabled'
  | 'request_invalid'
  | 'authority_absent'
  | 'revision_stale'
  | 'not_pristine';

export type InvalidateOutcome =
  | { readonly kind: 'invalidated'; readonly wire: InvalidatedWire }
  | { readonly kind: 'refused'; readonly reason: InvalidateRefusalReason; readonly field?: InvalidateField };
