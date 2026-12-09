import type {
  ReviewerChatClient,
  ReviewerChatFailure,
  ReviewerChatUsage,
} from '#reviewer-backend/application/ports/reviewer-chat-client.port.ts';
import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import type { FrozenReviewerBackend } from '#reviewer-backend/domain/frozen-reviewer-backend/frozen-reviewer-backend.model.ts';
import type { ReviewerRole } from '#reviewer-backend/domain/reviewer-role/reviewer-role.model.ts';

export interface ReviewerRolePorts {
  readonly client: ReviewerChatClient;
  readonly credentials: ReviewerCredentials;
}

export interface ReviewerRoleRequest {
  readonly backend: FrozenReviewerBackend;
  readonly role: ReviewerRole;
  readonly prompt: string;
}

export type ReviewerRoleFailure = ReviewerChatFailure | 'credential_missing';

export type ReviewerRoleOutcome =
  | { readonly kind: 'completed'; readonly content: string; readonly usage?: ReviewerChatUsage }
  | { readonly kind: 'failed'; readonly reason: ReviewerRoleFailure };
