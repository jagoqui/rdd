import { REVIEWER_ROLES } from '#reviewer-backend/domain/reviewer-role/reviewer-role.constants.ts';
import type { ReviewerRole } from '#reviewer-backend/domain/reviewer-role/reviewer-role.model.ts';
import { isSettingsRecord } from '#reviewer-backend/domain/reviewer-settings/is-settings-record/is-settings-record.ts';
import { parseRoleModel } from '#reviewer-backend/domain/reviewer-settings/parse-role-model/parse-role-model.ts';
import { DEFAULT_MODEL_KEY } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';
import type { ReviewerModels, RoleModel } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

const EMPTY_MODELS: ReviewerModels = { roles: {} };

export const parseReviewerModels = (raw: unknown): ReviewerModels | undefined => {
  if (raw === undefined) {
    return EMPTY_MODELS;
  }
  if (!isSettingsRecord(raw)) {
    return undefined;
  }
  const fallback = parseRoleModel(raw[DEFAULT_MODEL_KEY]);
  if (fallback.kind === 'invalid') {
    return undefined;
  }
  const roles: Partial<Record<ReviewerRole, RoleModel>> = {};
  for (const role of REVIEWER_ROLES) {
    const parsed = parseRoleModel(raw[role]);
    if (parsed.kind === 'invalid') {
      return undefined;
    }
    if (parsed.kind === 'valid') {
      roles[role] = parsed.value;
    }
  }
  return fallback.kind === 'valid' ? { default: fallback.value, roles } : { roles };
};
