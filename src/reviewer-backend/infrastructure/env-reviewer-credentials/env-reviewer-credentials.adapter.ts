import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import { REVIEWER_API_KEY_VARIABLE } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.constants.ts';
import type { ReviewerEnvironment } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.model.ts';

const HEADER_SAFE_KEY = /^[\u0021-\u007e]+$/u;

export const createEnvReviewerCredentials = (env: ReviewerEnvironment): ReviewerCredentials => ({
  apiKey: () => {
    const key = env[REVIEWER_API_KEY_VARIABLE]?.trim();
    return key !== undefined && HEADER_SAFE_KEY.test(key) ? key : undefined;
  },
});
