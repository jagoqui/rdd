import type { EscalationItem } from '#assessment/domain/escalation/escalation.model.ts';

export const MAX_ESCALATION_REASON_BYTES = 500;

export const ESCALATION_ITEMS: ReadonlyArray<EscalationItem> = [
  { number: 1, id: 'irreversible_data', label: 'data or irreversible effects' },
  { number: 2, id: 'security', label: 'security' },
  { number: 3, id: 'consumed_contract', label: 'contracts others consume' },
  { number: 4, id: 'concurrency', label: 'concurrency' },
  { number: 5, id: 'delivery_environment', label: 'delivery or environment' },
  { number: 6, id: 'untested_regression', label: 'no test would catch a regression' },
];
