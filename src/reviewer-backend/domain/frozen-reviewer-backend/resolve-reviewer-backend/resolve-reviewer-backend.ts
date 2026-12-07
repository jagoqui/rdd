import { REVIEWER_TEMPERATURE } from '#reviewer-backend/domain/frozen-reviewer-backend/frozen-reviewer-backend.constants.ts';
import type {
  FrozenReviewerBackend,
  ReviewerBackendResolution,
  ReviewerBackendUnavailableReason,
} from '#reviewer-backend/domain/frozen-reviewer-backend/frozen-reviewer-backend.model.ts';
import { resolveRoleModels } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-role-models/resolve-role-models.ts';
import type { ReviewerBackendInput } from '#reviewer-backend/domain/frozen-reviewer-backend/reviewer-backend-input.model.ts';
import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';
import type { ReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

const unavailable = (reason: ReviewerBackendUnavailableReason): ReviewerBackendResolution => ({
  kind: 'unavailable',
  reason,
});

const isModelAllowed = (settings: ReviewerSettings, roles: FrozenReviewerBackend['roles']): boolean => {
  const allowed = settings.allowlist?.models ?? [];
  return allowed.length === 0 || Object.values(roles).every((role) => allowed.includes(role.model));
};

export const resolveReviewerBackend = (input: ReviewerBackendInput): ReviewerBackendResolution => {
  const { settings, credentialAvailable } = input;
  if (settings.baseUrl === undefined) {
    return unavailable('reviewer_backend_not_configured');
  }
  const endpoint = normalizeBaseUrl(settings.baseUrl);
  if (endpoint.kind === 'invalid') {
    return unavailable('reviewer_endpoint_invalid');
  }
  if (settings.allowlist !== undefined && !settings.allowlist.baseUrls.includes(endpoint.baseUrl)) {
    return unavailable('reviewer_endpoint_not_allowed');
  }
  const roles = resolveRoleModels(settings.models);
  if (roles === undefined) {
    return unavailable('reviewer_model_missing');
  }
  if (!isModelAllowed(settings, roles)) {
    return unavailable('reviewer_model_not_allowed');
  }
  if (!credentialAvailable) {
    return unavailable('reviewer_credential_missing');
  }
  return { kind: 'ready', backend: { baseUrl: endpoint.baseUrl, temperature: REVIEWER_TEMPERATURE, roles } };
};
