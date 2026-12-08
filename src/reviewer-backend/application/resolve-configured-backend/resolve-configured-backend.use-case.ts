import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import type { ReviewerSettingsSource } from '#reviewer-backend/application/ports/reviewer-settings-source.port.ts';
import type { ReviewerBackendResolution } from '#reviewer-backend/domain/frozen-reviewer-backend/frozen-reviewer-backend.model.ts';
import { resolveReviewerBackend } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-reviewer-backend/resolve-reviewer-backend.ts';
import { mergeReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/merge-reviewer-settings/merge-reviewer-settings.ts';

interface ConfiguredBackendPorts {
  readonly settings: ReviewerSettingsSource;
  readonly credentials: ReviewerCredentials;
}

export const resolveConfiguredBackend = async ({
  settings,
  credentials,
}: ConfiguredBackendPorts): Promise<ReviewerBackendResolution> => {
  const reading = await settings.read();
  if (reading.kind === 'invalid') {
    return { kind: 'unavailable', reason: 'reviewer_settings_invalid' };
  }
  return resolveReviewerBackend({
    settings: mergeReviewerSettings(reading.layers),
    credentialAvailable: (await credentials.apiKey()) !== undefined,
  });
};
