import type { RoleRunner } from '#review-capture/application/ports/role-runner.port.ts';
import type { ReviewerRolePorts } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.model.ts';
import { runReviewerRole } from '#reviewer-backend/application/run-reviewer-role/run-reviewer-role.use-case.ts';
import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';
import type { ObserveRolePorts } from '#telemetry/application/observe-role/observe-role.model.ts';
import { observeRole } from '#telemetry/application/observe-role/observe-role.ts';

const ENDPOINT_INVALID_REASON = 'reviewer_endpoint_invalid';

// The only reviewer backend there is: an OpenAI-compatible chat endpoint. Its address is not reported.
const BACKEND_KIND = 'llm_api';

// RF-O1: with `telemetry`, each run reports the role, the model, the prompt size and the tokens, never their content.
export const createRoleRunner = (ports: ReviewerRolePorts, telemetry?: ObserveRolePorts): RoleRunner => ({
  run: async ({ reviewer, role, prompt }) => {
    const endpoint = normalizeBaseUrl(reviewer.baseUrl);
    if (endpoint.kind === 'invalid') {
      return { kind: 'failed', reason: ENDPOINT_INVALID_REASON };
    }
    const run = () => runReviewerRole(ports, { backend: { ...reviewer, baseUrl: endpoint.baseUrl }, role, prompt });
    return telemetry === undefined
      ? run()
      : observeRole(
          telemetry,
          { role, backend: BACKEND_KIND, model: reviewer.roles[role].model, contextBytes: Buffer.byteLength(prompt) },
          run,
        );
  },
});
