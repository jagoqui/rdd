import type { CandidateChange } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { isPassiveContent } from '#assessment/domain/passive-content/is-passive-content/is-passive-content.ts';

const contradicts = async (change: CandidateChange): Promise<boolean> =>
  !isPassiveContent({ path: change.stat.path, oldContent: await change.readOld(), newContent: await change.readNew() });

// Reads the bytes behind every passive candidate and names the paths whose content contradicts their extension.
export const findContradictedPaths = async (
  changes: ReadonlyArray<CandidateChange>,
  isPassiveCandidate: (stat: DiffStat) => boolean,
): Promise<ReadonlySet<string>> => {
  const contradicted = new Set<string>();
  for (const change of changes.filter(({ stat }) => isPassiveCandidate(stat))) {
    if (await contradicts(change)) {
      contradicted.add(change.stat.path);
    }
  }
  return contradicted;
};
