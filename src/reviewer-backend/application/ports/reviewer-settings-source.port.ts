import type { ReviewerSettingsLayers } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings-layers.model.ts';

export type ReviewerSettingsReading =
  | { readonly kind: 'valid'; readonly layers: ReviewerSettingsLayers }
  | { readonly kind: 'invalid' };

export interface ReviewerSettingsSource {
  readonly read: () => Promise<ReviewerSettingsReading>;
}
