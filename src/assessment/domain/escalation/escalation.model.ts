export const ESCALATION_ITEM_IDS = [
  'irreversible_data',
  'security',
  'consumed_contract',
  'concurrency',
  'delivery_environment',
  'untested_regression',
] as const;

export type EscalationItemId = (typeof ESCALATION_ITEM_IDS)[number];

export interface EscalationItem {
  readonly number: number;
  readonly id: EscalationItemId;
  readonly label: string;
}

export type EscalationFault = 'escalation_unpaired' | 'escalation_item_invalid' | 'escalation_reason_invalid';

export interface EscalationInput {
  readonly item?: number | string | undefined;
  readonly reason?: string | undefined;
}

export type EscalationParse =
  | { readonly kind: 'none' }
  | { readonly kind: 'escalated'; readonly item: EscalationItem; readonly reason: string }
  | { readonly kind: 'invalid'; readonly fault: EscalationFault };
