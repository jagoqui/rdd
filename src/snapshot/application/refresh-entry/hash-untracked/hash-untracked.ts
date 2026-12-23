import { join } from 'node:path';
import type { RefreshContext } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { rehashEntry } from '#snapshot/application/refresh-entry/rehash-entry/rehash-entry.ts';
import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';

// `git add -- <path>` for a path the index does not track: a file or a symlink is hashed like a tracked one is when
// it changes, anything else (a path that vanished, a directory, a special file) is not part of the candidate.
export const hashUntracked = async (context: RefreshContext, path: string): Promise<CandidateEntry | undefined> => {
  if (!(await context.leadingDirectoriesAreReal(path))) {
    return undefined;
  }
  const absolute = join(context.worktree, ...path.split('/'));
  const stat = await context.fs.lstat(absolute);
  if (stat === undefined || stat.kind === 'directory' || stat.kind === 'other') {
    return undefined;
  }
  return rehashEntry(context, { path, absolute, stat, group: [], stage0: undefined });
};
