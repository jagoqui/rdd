import type { ManifestEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { isGeneratedPath } from '#review-capture/domain/candidate-context/is-generated-path/is-generated-path.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';

const toEntry = (change: FileChange): ManifestEntry => ({
  path: change.path,
  ...(change.status === 'renamed' ? { oldPath: change.oldPath } : {}),
  status: change.status,
  binary: change.diff.binary,
  generated: isGeneratedPath(change.path),
  additions: change.diff.additions,
  deletions: change.diff.deletions,
});

export const buildManifest = (changes: ReadonlyArray<FileChange>): ReadonlyArray<ManifestEntry> =>
  changes.map((change) => toEntry(change));
