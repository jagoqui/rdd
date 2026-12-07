import { isSettingsRecord } from '#reviewer-backend/domain/reviewer-settings/is-settings-record/is-settings-record.ts';
import {
  MODEL_KEY,
  REASONING_EFFORT_KEY,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';
import type { RoleModel } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';
import type { ParsedPart } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings-parse.model.ts';

const INVALID = { kind: 'invalid' } as const;

const trimmedNonEmpty = (value: unknown): string | undefined => {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed === '' ? undefined : trimmed;
};

export const parseRoleModel = (raw: unknown): ParsedPart<RoleModel> => {
  if (raw === undefined) {
    return { kind: 'absent' };
  }
  if (!isSettingsRecord(raw)) {
    return INVALID;
  }
  const model = trimmedNonEmpty(raw[MODEL_KEY]);
  if (model === undefined) {
    return INVALID;
  }
  if (raw[REASONING_EFFORT_KEY] === undefined) {
    return { kind: 'valid', value: { model } };
  }
  const reasoningEffort = trimmedNonEmpty(raw[REASONING_EFFORT_KEY]);
  return reasoningEffort === undefined ? INVALID : { kind: 'valid', value: { model, reasoningEffort } };
};
