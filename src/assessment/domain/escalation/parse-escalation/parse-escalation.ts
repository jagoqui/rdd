import { ESCALATION_ITEMS, MAX_ESCALATION_REASON_BYTES } from '#assessment/domain/escalation/escalation.constants.ts';
import type {
  EscalationInput,
  EscalationItem,
  EscalationParse,
} from '#assessment/domain/escalation/escalation.model.ts';

const LINE_BREAK = /[\r\n]/u;
const encoder = new TextEncoder();

const findItem = (value: number | string): EscalationItem | undefined => {
  const token = typeof value === 'string' ? value.trim() : String(value);
  return ESCALATION_ITEMS.find((item) => item.id === token || String(item.number) === token);
};

const isValidReason = (reason: string): boolean =>
  reason !== '' && !LINE_BREAK.test(reason) && encoder.encode(reason).length <= MAX_ESCALATION_REASON_BYTES;

export const parseEscalation = ({ item, reason }: EscalationInput): EscalationParse => {
  if (item === undefined && reason === undefined) {
    return { kind: 'none' };
  }
  if (item === undefined || reason === undefined) {
    return { kind: 'invalid', fault: 'escalation_unpaired' };
  }
  const found = findItem(item);
  if (found === undefined) {
    return { kind: 'invalid', fault: 'escalation_item_invalid' };
  }
  const trimmed = reason.trim();
  return isValidReason(trimmed)
    ? { kind: 'escalated', item: found, reason: trimmed }
    : { kind: 'invalid', fault: 'escalation_reason_invalid' };
};
