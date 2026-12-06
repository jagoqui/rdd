import type { RefreshContext } from '#snapshot/application/refresh-entry/refresh-context.model.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';
import { MODE_GITLINK } from '#snapshot/domain/git-object/git-object.constants.ts';

const nestedHead = async (context: RefreshContext, absolute: string): Promise<string | undefined> => {
  const gitDir = await context.layoutReader.resolveGitDir(absolute);
  if (gitDir === undefined) {
    return undefined;
  }
  const commonDir = await context.layoutReader.resolveCommonDir(gitDir);
  return resolveHeadCommit(context.fs, context.objects, gitDir, commonDir);
};

// git read-cache.c check_removed: a directory stays tracked only as a gitlink whose HEAD resolves;
// a former gitlink keeps its oid when it cannot.
export const refreshDirectory = async (
  context: RefreshContext,
  path: string,
  absolute: string,
  stage0: IndexEntry | undefined,
): Promise<CandidateEntry | undefined> => {
  const head = await nestedHead(context, absolute);
  if (stage0?.mode === MODE_GITLINK) {
    return { path, mode: MODE_GITLINK, oid: head ?? stage0.oid, skipWorktree: false };
  }
  return head === undefined ? undefined : { path, mode: MODE_GITLINK, oid: head, skipWorktree: false };
};
