import type { ReopenField } from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';
import type { ReopenedWire } from '#review-reopen-results/domain/reopened-wire/reopened-wire.model.ts';

export type ReopenRefusalReason =
  | 'request_invalid'
  | 'authority_absent'
  | 'revision_stale'
  | 'target_mismatch'
  | 'state_ineligible'
  | 'lens_not_admitted'
  | 'authorization_mismatch';

export type ReopenOutcome =
  | { readonly kind: 'prepared'; readonly wire: ReopenedWire }
  | { readonly kind: 'reopened'; readonly wire: ReopenedWire }
  | { readonly kind: 'refused'; readonly reason: ReopenRefusalReason; readonly field?: ReopenField };
