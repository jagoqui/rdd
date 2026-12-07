import { LINES_PATTERN, ORDER_PATTERN } from '#compose-verb-handlers-capture-flags.constants.ts';
import type {
  BindingFlags,
  DeclarationFlags,
  HashFlags,
  InvalidFlag,
  Parsed,
  PlanFlags,
  SlotFlags,
} from '#compose-verb-handlers-capture-flags.model.ts';
import { REVIEW_LENSES } from '#review-capture/domain/review-lens/review-lens.constants.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';
import { isValidLineageId } from '#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts';

const parsed = <Value>(value: Value): Parsed<Value> => ({ kind: 'parsed', value });

const invalid = (code: InvalidFlag['code'], flag: string): InvalidFlag => ({ kind: 'invalid', code, flag });

const required = (flags: CommandFlags, name: string): Parsed<string> => {
  const value = flags[name];
  return value === undefined ? invalid('flag_value_missing', name) : parsed(value);
};

export const parseBinding = (flags: CommandFlags): Parsed<BindingFlags> => {
  const lineage = required(flags, 'lineage');
  const target = required(flags, 'target');
  const revision = required(flags, 'expected-revision');
  if (lineage.kind === 'invalid') {
    return lineage;
  }
  if (!isValidLineageId(lineage.value)) {
    return invalid('invalid_lineage_id', 'lineage');
  }
  if (target.kind === 'invalid') {
    return target;
  }
  return revision.kind === 'invalid'
    ? revision
    : parsed({ lineage: lineage.value, target: target.value, revision: revision.value });
};

const parseLens = (flags: CommandFlags): Parsed<SlotFlags['lens']> => {
  const lens = required(flags, 'lens');
  if (lens.kind === 'invalid') {
    return lens;
  }
  const known = REVIEW_LENSES.find((candidate) => candidate === lens.value);
  return known === undefined ? invalid('flag_value_invalid', 'lens') : parsed(known);
};

const parseOrder = (flags: CommandFlags): Parsed<number> => {
  const order = required(flags, 'order');
  if (order.kind === 'invalid') {
    return order;
  }
  return ORDER_PATTERN.test(order.value) ? parsed(Number(order.value)) : invalid('flag_value_invalid', 'order');
};

export const parseSlot = (flags: CommandFlags): Parsed<SlotFlags> => {
  const binding = parseBinding(flags);
  const lens = parseLens(flags);
  const order = parseOrder(flags);
  const subjectHash = required(flags, 'subject-hash');
  if (binding.kind === 'invalid') {
    return binding;
  }
  if (lens.kind === 'invalid') {
    return lens;
  }
  if (order.kind === 'invalid') {
    return order;
  }
  return subjectHash.kind === 'invalid'
    ? subjectHash
    : parsed({ ...binding.value, lens: lens.value, order: order.value, subjectHash: subjectHash.value });
};

export const parseHash = (flags: CommandFlags): Parsed<HashFlags> => {
  const binding = parseBinding(flags);
  const requestHash = required(flags, 'request-hash');
  if (binding.kind === 'invalid') {
    return binding;
  }
  return requestHash.kind === 'invalid' ? requestHash : parsed({ ...binding.value, requestHash: requestHash.value });
};

export const parsePlan = (flags: CommandFlags): Parsed<PlanFlags> => {
  const hash = parseHash(flags);
  const lines = required(flags, 'correction-lines');
  if (hash.kind === 'invalid') {
    return hash;
  }
  if (lines.kind === 'invalid') {
    return lines;
  }
  return parsed({ ...hash.value, correctionLines: LINES_PATTERN.test(lines.value) ? Number(lines.value) : Number.NaN });
};

export const parseDeclaration = (flags: CommandFlags): Parsed<DeclarationFlags> => {
  const slot = parseSlot(flags);
  const reason = required(flags, 'reason');
  const { detail } = flags;
  if (slot.kind === 'invalid') {
    return slot;
  }
  if (reason.kind === 'invalid') {
    return reason;
  }
  return parsed({ ...slot.value, reason: reason.value, ...(detail === undefined ? {} : { detail }) });
};
