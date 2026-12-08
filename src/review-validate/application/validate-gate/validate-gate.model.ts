import type { GateResultWire } from '#review-validate/domain/gate-result-wire/gate-result-wire.model.ts';

export type ValidateOutcome =
  | { readonly kind: 'reported'; readonly wire: GateResultWire }
  | { readonly kind: 'refused'; readonly reason: 'gate_invalid' };
