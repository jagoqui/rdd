import type { GitConfig } from '#snapshot/domain/git-config/git-config.model.ts';

export interface RepositoryLayout {
  readonly worktree: string;
  readonly gitDir: string;
  readonly commonDir: string;
  readonly config: GitConfig;
}
