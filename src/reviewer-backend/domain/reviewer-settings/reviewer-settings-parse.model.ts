import type { ReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export type ParsedPart<Value> =
  | { readonly kind: 'absent' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'valid'; readonly value: Value };

export type ParsedReviewerSettings =
  | { readonly kind: 'valid'; readonly settings: ReviewerSettings }
  | { readonly kind: 'invalid' };
