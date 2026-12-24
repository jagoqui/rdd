import type { RepairedWire } from '#review-repair/domain/repaired-wire/repaired-wire.model.ts';

export type RepairOutcome =
  | { readonly kind: 'prepared'; readonly wire: RepairedWire }
  | { readonly kind: 'repaired'; readonly wire: RepairedWire }
  | { readonly kind: 'refused'; readonly reason: string; readonly field?: string };
