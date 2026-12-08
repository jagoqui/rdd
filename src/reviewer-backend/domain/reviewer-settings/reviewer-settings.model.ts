import type { ReviewerRole } from '#reviewer-backend/domain/reviewer-role/reviewer-role.model.ts';

export interface RoleModel {
  readonly model: string;
  readonly reasoningEffort?: string;
}

export interface ReviewerAllowlist {
  readonly baseUrls: ReadonlyArray<string>;
  readonly models: ReadonlyArray<string>;
}

export interface ReviewerModels {
  readonly default?: RoleModel;
  readonly roles: Readonly<Partial<Record<ReviewerRole, RoleModel>>>;
}

export interface ReviewerSettings {
  readonly baseUrl?: string;
  readonly models: ReviewerModels;
  readonly allowlist?: ReviewerAllowlist;
}
