import type { ReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export interface ReviewerBackendInput {
  readonly settings: ReviewerSettings;
  readonly credentialAvailable: boolean;
}
