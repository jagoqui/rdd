import {
  MAX_SIMILARITY_SCORE,
  MINIMUM_RENAME_SCORE,
  RENAME_LIMIT,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import type {
  BlobStore,
  EntryPair,
  RenameMatch,
  TreeEntry,
} from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { comparePaths } from '#review-capture/domain/candidate-context/compare-paths/compare-paths.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';
import { entryContent } from '#review-capture/domain/candidate-context/entry-content/entry-content.ts';
import { similarityScore } from '#review-capture/domain/candidate-context/similarity-score/similarity-score.ts';
import { FULL_SIMILARITY_PERCENT } from '#review-capture/domain/patch/patch.constants.ts';

interface Candidate {
  readonly source: TreeEntry;
  readonly target: TreeEntry;
  readonly score: number;
}

interface ExactPass {
  readonly matches: ReadonlyArray<RenameMatch>;
  readonly sources: ReadonlyArray<TreeEntry>;
  readonly targets: ReadonlyArray<TreeEntry>;
}

const baseName = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

const shareName = (source: TreeEntry, target: TreeEntry): boolean => baseName(source.path) === baseName(target.path);

const isRegular = (entry: TreeEntry): boolean => entryClass(entry) === 'regular';

const isExactMatch = (source: TreeEntry, target: TreeEntry): boolean =>
  source.id === target.id && entryClass(source) === entryClass(target) && entryClass(source) !== 'gitlink';

const pickExactSource = (target: TreeEntry, sources: ReadonlyArray<TreeEntry>): TreeEntry | undefined => {
  const identical = sources.filter((source) => isExactMatch(source, target));
  return identical.find((source) => shareName(source, target)) ?? identical[0];
};

const matchExact = (sources: ReadonlyArray<TreeEntry>, targets: ReadonlyArray<TreeEntry>): ExactPass => {
  const matches: Array<RenameMatch> = [];
  const unmatched: Array<TreeEntry> = [];
  let free = sources;
  for (const target of targets) {
    const source = pickExactSource(target, free);
    if (source === undefined) {
      unmatched.push(target);
      continue;
    }
    matches.push({ source, target, similarity: FULL_SIMILARITY_PERCENT });
    free = free.filter((candidate) => candidate !== source);
  }
  return { matches, sources: free, targets: unmatched };
};

const compareCandidates = (left: Candidate, right: Candidate): number =>
  [
    right.score - left.score,
    Number(shareName(right.source, right.target)) - Number(shareName(left.source, left.target)),
    comparePaths(left.source.path, right.source.path),
    comparePaths(left.target.path, right.target.path),
  ].reduce((decided, difference) => (decided === 0 ? difference : decided), 0);

const scoreCandidates = (
  sources: ReadonlyArray<TreeEntry>,
  targets: ReadonlyArray<TreeEntry>,
  blobs: BlobStore,
): ReadonlyArray<Candidate> =>
  sources.flatMap((source) =>
    targets.flatMap((target) => {
      const score = similarityScore(entryContent(target, blobs), entryContent(source, blobs));
      return score >= MINIMUM_RENAME_SCORE ? [{ source, target, score }] : [];
    }),
  );

const assignBestFirst = (candidates: ReadonlyArray<Candidate>): ReadonlyArray<RenameMatch> => {
  const usedSources = new Set<TreeEntry>();
  const usedTargets = new Set<TreeEntry>();
  const matches: Array<RenameMatch> = [];
  for (const { source, target, score } of [...candidates].sort(compareCandidates)) {
    if (usedSources.has(source) || usedTargets.has(target)) {
      continue;
    }
    usedSources.add(source);
    usedTargets.add(target);
    matches.push({ source, target, similarity: Math.floor((score * FULL_SIMILARITY_PERCENT) / MAX_SIMILARITY_SCORE) });
  }
  return matches;
};

const exceedsRenameLimit = (sources: number, targets: number): boolean =>
  sources === 0 || targets === 0 || Math.floor(RENAME_LIMIT / targets) < sources;

const matchBySimilarity = (
  sources: ReadonlyArray<TreeEntry>,
  targets: ReadonlyArray<TreeEntry>,
  blobs: BlobStore,
): ReadonlyArray<RenameMatch> => {
  const regularSources = sources.filter(isRegular);
  const regularTargets = targets.filter(isRegular);
  return exceedsRenameLimit(regularSources.length, regularTargets.length)
    ? []
    : assignBestFirst(scoreCandidates(regularSources, regularTargets, blobs));
};

export const detectRenames = (pairs: ReadonlyArray<EntryPair>, blobs: BlobStore): ReadonlyArray<RenameMatch> => {
  const deleted = pairs.flatMap(({ before, after }) => (before !== undefined && after === undefined ? [before] : []));
  const added = pairs.flatMap(({ before, after }) => (before === undefined && after !== undefined ? [after] : []));
  const exact = matchExact(deleted, added);
  return [...exact.matches, ...matchBySimilarity(exact.sources, exact.targets, blobs)];
};
