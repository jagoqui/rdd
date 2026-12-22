import { DEV_NULL } from '#review-capture/domain/patch/patch.constants.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';
import { renderHunk } from '#review-capture/domain/patch/render-hunk/render-hunk.ts';
import { matchBy } from '#shared/domain/match-kind/match-kind.ts';

const absentId = (id: string): string => '0'.repeat(id.length);

const modeChange = (oldMode: string, newMode: string): ReadonlyArray<string> =>
  oldMode === newMode ? [] : [`old mode ${oldMode}`, `new mode ${newMode}`];

const indexLine = (oldId: string, newId: string, mode: string | undefined): ReadonlyArray<string> => {
  if (oldId === newId) {
    return [];
  }
  return [mode === undefined ? `index ${oldId}..${newId}` : `index ${oldId}..${newId} ${mode}`];
};

const oldPathOf = (change: FileChange): string => (change.status === 'renamed' ? change.oldPath : change.path);

const detailLines = (change: FileChange): ReadonlyArray<string> => {
  return matchBy('status', change, {
    added: (added): ReadonlyArray<string> => [
      `new file mode ${added.newMode}`,
      ...indexLine(absentId(added.newId), added.newId, undefined),
    ],
    deleted: (deleted) => [
      `deleted file mode ${deleted.oldMode}`,
      ...indexLine(deleted.oldId, absentId(deleted.oldId), undefined),
    ],
    modified: (modified) => [
      ...modeChange(modified.oldMode, modified.newMode),
      ...indexLine(
        modified.oldId,
        modified.newId,
        modified.oldMode === modified.newMode ? modified.newMode : undefined,
      ),
    ],
    renamed: (renamed) => [
      ...modeChange(renamed.oldMode, renamed.newMode),
      `similarity index ${renamed.similarity}%`,
      `rename from ${quotePath(renamed.oldPath)}`,
      `rename to ${quotePath(renamed.path)}`,
      ...indexLine(renamed.oldId, renamed.newId, renamed.oldMode === renamed.newMode ? renamed.newMode : undefined),
    ],
  });
};

const hasContentChange = (change: FileChange): boolean => {
  return matchBy('status', change, {
    added: (): boolean => true,
    deleted: () => true,
    modified: ({ oldId, newId }) => oldId !== newId,
    renamed: ({ oldId, newId }) => oldId !== newId,
  });
};

const bodyOf = (change: FileChange, oldLabel: string, newLabel: string): string => {
  if (!hasContentChange(change)) {
    return '';
  }
  if (change.diff.binary) {
    return `Binary files ${oldLabel} and ${newLabel} differ\n`;
  }
  if (change.diff.hunks.length === 0) {
    return '';
  }
  const tab = (label: string): string => (label.includes(' ') ? '\t' : '');
  return `--- ${oldLabel}${tab(oldLabel)}\n+++ ${newLabel}${tab(newLabel)}\n${change.diff.hunks.map((hunk) => renderHunk(hunk)).join('')}`;
};

export const renderFilePatch = (change: FileChange): string => {
  const oldName = quotePath(`a/${oldPathOf(change)}`);
  const newName = quotePath(`b/${change.path}`);
  const oldLabel = change.status === 'added' ? DEV_NULL : oldName;
  const newLabel = change.status === 'deleted' ? DEV_NULL : newName;
  const header = [`diff --git ${oldName} ${newName}`, ...detailLines(change)].join('\n');
  return `${header}\n${bodyOf(change, oldLabel, newLabel)}`;
};
