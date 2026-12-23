import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface DiscoverUntrackedRequest {
  readonly fs: RepositoryFs;
  readonly worktree: string;
  readonly commonDir: string;
  // Every path the index tracks (a gitlink included): a tracked path is never untracked, whatever the ignore rules say.
  readonly trackedPaths: ReadonlySet<string>;
  // Absolute paths of the excludes files below `info/exclude` in precedence (`core.excludesFile`), when the caller has them.
  readonly globalExcludeFiles?: ReadonlyArray<string>;
}
