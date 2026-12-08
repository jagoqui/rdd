import { ROLE_CAPTURE_TIMEOUT_MS } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.constants.ts';
import type {
  ReviewerRoleOutcome,
  ReviewerRolePorts,
  ReviewerRoleRequest,
} from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.model.ts';

export const runReviewerRole = async (
  { client, credentials }: ReviewerRolePorts,
  { backend, role, prompt }: ReviewerRoleRequest,
): Promise<ReviewerRoleOutcome> => {
  const apiKey = await credentials.apiKey();
  if (apiKey === undefined) {
    return { kind: 'failed', reason: 'credential_missing' };
  }
  const { model, reasoningEffort } = backend.roles[role];
  return client.complete({
    baseUrl: backend.baseUrl,
    apiKey,
    model,
    ...(reasoningEffort === undefined ? {} : { reasoningEffort }),
    temperature: backend.temperature,
    prompt,
    timeoutMs: ROLE_CAPTURE_TIMEOUT_MS,
  });
};
