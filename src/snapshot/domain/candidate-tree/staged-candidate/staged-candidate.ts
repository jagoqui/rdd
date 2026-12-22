import type { CandidateEntry } from '#snapshot/domain/candidate-tree/candidate-tree.model.ts';
import type { IndexEntryGroup } from '#snapshot/domain/git-index/git-index.model.ts';
import type { RefusalCollector } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

// `git write-tree` on the index as it is: stage-0 blobs only, intent-to-add entries left out,
// and an unmerged path cannot be written at all.
export const stagedCandidate = (
  groups: ReadonlyArray<IndexEntryGroup>,
  refusals: RefusalCollector,
): Array<CandidateEntry> => {
  const entries: Array<CandidateEntry> = [];
  for (const group of groups) {
    if (group.some((entry) => entry.stage > 0)) {
      refusals.refuse('unmerged-index', group[0].path);
      continue;
    }
    const [entry] = group;
    if (!entry.intentToAdd) {
      entries.push({ path: entry.path, mode: entry.mode, oid: entry.oid, skipWorktree: entry.skipWorktree });
    }
  }
  return entries;
};
