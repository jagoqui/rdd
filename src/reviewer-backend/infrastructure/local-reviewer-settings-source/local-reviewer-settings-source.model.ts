import type { ReviewerEnvironment } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface LocalReviewerSettingsSourceOptions {
  readonly fs: RepositoryFs;
  readonly env: ReviewerEnvironment;
  readonly homeDir: string;
  readonly workspaceSettingsPath: string;
}

export type JsonFileReading =
  | { readonly kind: 'absent' }
  | { readonly kind: 'invalid' }
  | { readonly kind: 'valid'; readonly value: unknown };
