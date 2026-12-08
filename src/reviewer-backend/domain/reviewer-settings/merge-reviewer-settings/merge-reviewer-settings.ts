import { REVIEWER_ROLES } from '#reviewer-backend/domain/reviewer-role/reviewer-role.constants.ts';
import type { ReviewerRole } from '#reviewer-backend/domain/reviewer-role/reviewer-role.model.ts';
import type {
  ReviewerModels,
  ReviewerSettings,
  RoleModel,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';
import type { ReviewerSettingsLayers } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings-layers.model.ts';

const mergeRoles = (layers: ReviewerSettingsLayers): ReviewerModels['roles'] => {
  const roles: Partial<Record<ReviewerRole, RoleModel>> = {};
  for (const role of REVIEWER_ROLES) {
    const model =
      layers.environment.models.roles[role] ?? layers.workspaceModels.roles[role] ?? layers.global.models.roles[role];
    if (model !== undefined) {
      roles[role] = model;
    }
  }
  return roles;
};

const mergeModels = (layers: ReviewerSettingsLayers): ReviewerModels => {
  const fallback = layers.environment.models.default ?? layers.workspaceModels.default ?? layers.global.models.default;
  const roles = mergeRoles(layers);
  return fallback === undefined ? { roles } : { default: fallback, roles };
};

export const mergeReviewerSettings = (layers: ReviewerSettingsLayers): ReviewerSettings => {
  const baseUrl = layers.environment.baseUrl ?? layers.global.baseUrl;
  const allowlist = layers.environment.allowlist ?? layers.global.allowlist;
  return {
    ...(baseUrl === undefined ? {} : { baseUrl }),
    models: mergeModels(layers),
    ...(allowlist === undefined ? {} : { allowlist }),
  };
};
