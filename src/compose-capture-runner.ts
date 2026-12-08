import type { RoleRunner } from '#review-capture/application/ports/role-runner.port.ts';
import type { ReviewerRolePorts } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.model.ts';
import { runReviewerRole } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.use-case.ts';
import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';

const ENDPOINT_INVALID_REASON = 'reviewer_endpoint_invalid';

export const createRoleRunner = (ports: ReviewerRolePorts): RoleRunner => ({
  run: async ({ reviewer, role, prompt }) => {
    const endpoint = normalizeBaseUrl(reviewer.baseUrl);
    if (endpoint.kind === 'invalid') {
      return { kind: 'failed', reason: ENDPOINT_INVALID_REASON };
    }
    return runReviewerRole(ports, { backend: { ...reviewer, baseUrl: endpoint.baseUrl }, role, prompt });
  },
});
