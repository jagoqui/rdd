import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';

export const changedSkipWorktreePaths = (
  candidate: ReadonlyArray<CandidateEntry>,
  changed: ReadonlyArray<string>,
): Array<string> => {
  const changedPaths = new Set(changed);
  return candidate.filter((entry) => entry.skipWorktree && changedPaths.has(entry.path)).map((entry) => entry.path);
};
