import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';
import { isSettingsRecord } from '#reviewer-backend/domain/reviewer-settings/is-settings-record/is-settings-record.ts';
import {
  ALLOWLIST_BASE_URLS_KEY,
  ALLOWLIST_MODELS_KEY,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';
import type { ReviewerAllowlist } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';
import type { ParsedPart } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings-parse.model.ts';

const INVALID = { kind: 'invalid' } as const;

const stringsOf = (raw: unknown): ReadonlyArray<string> | undefined => {
  if (raw === undefined) {
    return [];
  }
  if (!Array.isArray(raw)) {
    return undefined;
  }
  const entries: ReadonlyArray<unknown> = raw;
  const strings = entries.filter((entry): entry is string => typeof entry === 'string');
  return strings.length === entries.length ? strings : undefined;
};

const normalizedBaseUrls = (entries: ReadonlyArray<string>): ReadonlyArray<string> | undefined => {
  const baseUrls: Array<string> = [];
  for (const entry of entries) {
    const normalized = normalizeBaseUrl(entry);
    if (normalized.kind === 'invalid') {
      return undefined;
    }
    baseUrls.push(normalized.baseUrl);
  }
  return baseUrls;
};

export const parseReviewerAllowlist = (raw: unknown): ParsedPart<ReviewerAllowlist> => {
  if (raw === undefined) {
    return { kind: 'absent' };
  }
  if (!isSettingsRecord(raw)) {
    return INVALID;
  }
  const rawBaseUrls = stringsOf(raw[ALLOWLIST_BASE_URLS_KEY]);
  const models = stringsOf(raw[ALLOWLIST_MODELS_KEY]);
  const baseUrls = rawBaseUrls === undefined ? undefined : normalizedBaseUrls(rawBaseUrls);
  return baseUrls === undefined || models === undefined ? INVALID : { kind: 'valid', value: { baseUrls, models } };
};
