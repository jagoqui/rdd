import { SYMLINK_MODE } from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import type { EntryClass, TreeEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';

export const entryClass = (entry: TreeEntry): EntryClass => {
  if (entry.kind === 'commit') {
    return 'gitlink';
  }
  return entry.mode === SYMLINK_MODE ? 'symlink' : 'regular';
};
