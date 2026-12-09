import type { FrozenReviewer } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { CaptureRole } from '#review-capture/domain/capture-role/capture-role.model.ts';

export interface RoleRunRequest {
  readonly reviewer: FrozenReviewer;
  readonly role: CaptureRole;
  readonly prompt: string;
}

export interface RoleRunUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export type RoleRunOutcome =
  | { readonly kind: 'completed'; readonly content: string; readonly usage?: RoleRunUsage }
  | { readonly kind: 'failed'; readonly reason: string };

export interface RoleRunner {
  readonly run: (request: RoleRunRequest) => Promise<RoleRunOutcome>;
}
