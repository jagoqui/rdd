import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import { normalizeReviewerApiKey } from '#reviewer-backend/domain/reviewer-api-key/normalize-reviewer-api-key.ts';
import { REVIEWER_API_KEY_VARIABLE } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.constants.ts';
import type { ReviewerEnvironment } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.model.ts';

export const createEnvReviewerCredentials = (env: ReviewerEnvironment): ReviewerCredentials => ({
  apiKey: async () => normalizeReviewerApiKey(env[REVIEWER_API_KEY_VARIABLE]),
});
