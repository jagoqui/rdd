import { formatRenameName } from '#review-capture/domain/patch/format-rename-name/format-rename-name.ts';
import { BINARY_NUMSTAT_COUNT } from '#review-capture/domain/patch/patch.constants.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';

const nameOf = (change: FileChange): string =>
  change.status === 'renamed' ? formatRenameName(change.oldPath, change.path) : quotePath(change.path);

const renderLine = (change: FileChange): string => {
  const { binary, additions, deletions } = change.diff;
  const counts = binary ? [BINARY_NUMSTAT_COUNT, BINARY_NUMSTAT_COUNT] : [String(additions), String(deletions)];
  return `${counts.join('\t')}\t${nameOf(change)}\n`;
};

export const renderNumstat = (changes: ReadonlyArray<FileChange>): string => changes.map(renderLine).join('');
