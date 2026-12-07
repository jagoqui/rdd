import {
  NAME_STATUS_LETTERS,
  RENAME_LETTER,
  RENAME_SCORE_WIDTH,
} from '#review-capture/domain/patch/patch.constants.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';

const renderLine = (change: FileChange): string => {
  if (change.status === 'renamed') {
    const score = String(change.similarity).padStart(RENAME_SCORE_WIDTH, '0');
    return `${RENAME_LETTER}${score}\t${quotePath(change.oldPath)}\t${quotePath(change.path)}\n`;
  }
  return `${NAME_STATUS_LETTERS[change.status]}\t${quotePath(change.path)}\n`;
};

export const renderNameStatus = (changes: ReadonlyArray<FileChange>): string => changes.map(renderLine).join('');
