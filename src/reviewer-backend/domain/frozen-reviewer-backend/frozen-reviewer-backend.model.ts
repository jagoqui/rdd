import type { ReviewerRole } from '#reviewer-backend/domain/reviewer-role/reviewer-role.model.ts';
import type { RoleModel } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export interface FrozenReviewerBackend {
  readonly baseUrl: string;
  readonly temperature: number;
  readonly roles: Readonly<Record<ReviewerRole, RoleModel>>;
}

export type ReviewerBackendUnavailableReason =
  | 'reviewer_settings_invalid'
  | 'reviewer_backend_not_configured'
  | 'reviewer_endpoint_invalid'
  | 'reviewer_endpoint_not_allowed'
  | 'reviewer_model_missing'
  | 'reviewer_model_not_allowed'
  | 'reviewer_credential_missing';

export type ReviewerBackendResolution =
  | { readonly kind: 'ready'; readonly backend: FrozenReviewerBackend }
  | { readonly kind: 'unavailable'; readonly reason: ReviewerBackendUnavailableReason };
