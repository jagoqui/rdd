import type { CapabilitiesWire } from '#review-capabilities/domain/capabilities-wire/capabilities-wire.model.ts';

export interface CapabilitiesRequest {
  readonly contract?: string | undefined;
}

export type CapabilitiesOutcome =
  | { readonly kind: 'described'; readonly wire: CapabilitiesWire }
  | { readonly kind: 'refused'; readonly reason: 'contract_unsupported' };
