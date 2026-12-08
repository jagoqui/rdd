import type { RepositoryLayout } from '#snapshot/domain/repository-layout/repository-layout.model.ts';

export interface RepositoryLayoutReader {
  readonly discover: (worktree: string, globalConfigPaths: ReadonlyArray<string>) => Promise<RepositoryLayout>;
  readonly resolveGitDir: (worktree: string) => Promise<string | undefined>;
  readonly resolveCommonDir: (gitDir: string) => Promise<string>;
}
