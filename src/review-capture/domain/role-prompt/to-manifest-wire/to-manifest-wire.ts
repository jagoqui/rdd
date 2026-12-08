import type { ManifestEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import {
  ADDITIONS_KEY,
  BINARY_KEY,
  DELETIONS_KEY,
  GENERATED_KEY,
  OLD_PATH_KEY,
  PATH_KEY,
  STATUS_KEY,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

export const toManifestWire = (entry: ManifestEntry): Record<string, unknown> => ({
  [PATH_KEY]: entry.path,
  ...(entry.oldPath === undefined ? {} : { [OLD_PATH_KEY]: entry.oldPath }),
  [STATUS_KEY]: entry.status,
  [BINARY_KEY]: entry.binary,
  [GENERATED_KEY]: entry.generated,
  [ADDITIONS_KEY]: entry.additions,
  [DELETIONS_KEY]: entry.deletions,
});
