import type { ReclaimedWire } from '#review-reclaim/domain/reclaimed-wire/reclaimed-wire.model.ts';

export type ReclaimOutcome =
  | { readonly kind: 'reclaimed'; readonly wire: ReclaimedWire }
  | { readonly kind: 'refused'; readonly reason: string; readonly field?: string };
