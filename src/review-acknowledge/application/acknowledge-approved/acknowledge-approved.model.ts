import type { AcknowledgeField } from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.model.ts';
import type { AcknowledgedWire } from '#review-acknowledge/domain/acknowledged-wire/acknowledged-wire.model.ts';
import type { AcknowledgementRefusal } from '#review-acknowledge/domain/judge-acknowledgement/judge-acknowledgement.model.ts';

export type AcknowledgeRefusalReason =
  | 'request_invalid'
  | 'authority_absent'
  | 'revision_stale'
  | AcknowledgementRefusal;

export type AcknowledgeOutcome =
  | { readonly kind: 'acknowledged'; readonly wire: AcknowledgedWire }
  | { readonly kind: 'refused'; readonly reason: AcknowledgeRefusalReason; readonly field?: AcknowledgeField };
