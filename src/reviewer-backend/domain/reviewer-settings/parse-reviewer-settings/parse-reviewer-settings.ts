import { isSettingsRecord } from '#reviewer-backend/domain/reviewer-settings/is-settings-record/is-settings-record.ts';
import { parseReviewerAllowlist } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-allowlist/parse-reviewer-allowlist.ts';
import { parseReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts';
import {
  ALLOWLIST_KEY,
  BASE_URL_KEY,
  MODELS_KEY,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';
import type { ParsedReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings-parse.model.ts';

const INVALID: ParsedReviewerSettings = { kind: 'invalid' };

export const parseReviewerSettings = (raw: unknown): ParsedReviewerSettings => {
  if (!isSettingsRecord(raw)) {
    return INVALID;
  }
  const baseUrl = raw[BASE_URL_KEY];
  const models = parseReviewerModels(raw[MODELS_KEY]);
  const allowlist = parseReviewerAllowlist(raw[ALLOWLIST_KEY]);
  if (models === undefined || allowlist.kind === 'invalid' || (baseUrl !== undefined && typeof baseUrl !== 'string')) {
    return INVALID;
  }
  return {
    kind: 'valid',
    settings: {
      ...(baseUrl === undefined ? {} : { baseUrl }),
      models,
      ...(allowlist.kind === 'valid' ? { allowlist: allowlist.value } : {}),
    },
  };
};
