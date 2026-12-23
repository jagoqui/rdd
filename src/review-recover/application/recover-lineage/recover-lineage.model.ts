import type { RecoveredWire } from '#review-recover/domain/recovered-wire/recovered-wire.model.ts';

export type RecoverOutcome =
  | { readonly kind: 'prepared'; readonly wire: RecoveredWire }
  | { readonly kind: 'recovered'; readonly wire: RecoveredWire }
  | { readonly kind: 'refused'; readonly reason: string; readonly field?: string };
