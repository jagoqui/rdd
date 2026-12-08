import type { ReviewPortsOptions } from '#compose.model.ts';
import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import { createEnvReviewerCredentials } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.adapter.ts';

// Every composition site reads the credential through this one seam: the server's shared object, else the environment.
export const credentialsOf = ({
  credentials,
  env,
}: Pick<ReviewPortsOptions, 'credentials' | 'env'>): ReviewerCredentials =>
  credentials ?? createEnvReviewerCredentials(env);
