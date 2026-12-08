import type {
  ReviewerModels,
  ReviewerSettings,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

export interface ReviewerSettingsLayers {
  readonly global: ReviewerSettings;
  readonly workspaceModels: ReviewerModels;
  readonly environment: ReviewerSettings;
}
