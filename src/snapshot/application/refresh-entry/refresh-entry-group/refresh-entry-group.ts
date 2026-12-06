import { join } from 'node:path';
import type { RefreshContext } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { refreshDirectory } from '#snapshot/application/refresh-entry/refresh-directory/refresh-directory.ts';
import { rehashEntry } from '#snapshot/application/refresh-entry/rehash-entry/rehash-entry.ts';
import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import { statMatchesEntry } from '#snapshot/domain/candidate-tree/stat-matches-entry/stat-matches-entry.ts';
import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';
import type { IndexEntry, IndexEntryGroup } from '#snapshot/domain/git-index/git-index.model.ts';
import { isRacyEntry } from '#snapshot/domain/git-index/is-racy-entry/is-racy-entry.ts';

const keep = (entry: IndexEntry, skipWorktree: boolean): CandidateEntry => ({
  path: entry.path,
  mode: entry.mode,
  oid: entry.oid,
  skipWorktree,
});

const isUnchanged = (context: RefreshContext, stat: FileStat, stage0: IndexEntry | undefined): stage0 is IndexEntry =>
  stage0 !== undefined &&
  !stage0.intentToAdd &&
  !isRacyEntry(context.indexStat, stage0) &&
  statMatchesEntry(stat, stage0, context.settings);

// `git add -u -- .` for the entries of one path (all stages): untouched entries keep their oid,
// deleted ones are dropped and changed ones are rehashed.
export const refreshEntryGroup = async (
  context: RefreshContext,
  group: Readonly<IndexEntryGroup>,
): Promise<CandidateEntry | undefined> => {
  const path = group[0].path;
  const stage0 = group.find((entry) => entry.stage === 0);
  if (stage0 !== undefined && (stage0.skipWorktree || stage0.assumeValid)) {
    return keep(stage0, stage0.skipWorktree);
  }
  if (!(await context.leadingDirectoriesAreReal(path))) {
    return undefined;
  }
  const absolute = join(context.worktree, ...path.split('/'));
  const stat = await context.fs.lstat(absolute);
  if (stat?.kind === 'directory') {
    return refreshDirectory(context, path, absolute, stage0);
  }
  if (stat === undefined || stat.kind === 'other') {
    return undefined;
  }
  if (isUnchanged(context, stat, stage0)) {
    return keep(stage0, false);
  }
  return rehashEntry(context, { path, absolute, stat, group, stage0 });
};
