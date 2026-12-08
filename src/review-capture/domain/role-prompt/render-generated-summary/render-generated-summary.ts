import type { ManifestEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import {
  ADDITIONS_KEY,
  BINARY_KEY,
  CONTENT_OMITTED_KEY,
  DELETIONS_KEY,
  DISCLOSURE_KEY,
  GENERATED_DISCLOSURE,
  GENERATED_KEY,
  OLD_PATH_KEY,
  PATH_KEY,
  STATUS_KEY,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

const describeEntry = (entry: ManifestEntry): Record<string, unknown> => ({
  [STATUS_KEY]: entry.status,
  ...(entry.oldPath === undefined ? {} : { [OLD_PATH_KEY]: entry.oldPath }),
  [ADDITIONS_KEY]: entry.additions,
  [DELETIONS_KEY]: entry.deletions,
  [BINARY_KEY]: entry.binary,
});

export const renderGeneratedSummary = (path: string, entry: ManifestEntry | undefined): string =>
  JSON.stringify({
    [PATH_KEY]: path,
    ...(entry === undefined ? {} : describeEntry(entry)),
    [GENERATED_KEY]: true,
    [CONTENT_OMITTED_KEY]: true,
    [DISCLOSURE_KEY]: GENERATED_DISCLOSURE,
  });
