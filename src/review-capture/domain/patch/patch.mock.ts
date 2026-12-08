import type { FileDiff } from '#review-capture/domain/diff/diff.model.ts';
import type {
  AddedChange,
  DeletedChange,
  ModifiedChange,
  RenamedChange,
} from '#review-capture/domain/patch/patch.model.ts';

export const createFileDiff = (overrides: Partial<FileDiff> = {}): FileDiff => ({
  binary: false,
  hunks: [],
  additions: 0,
  deletions: 0,
  newLineCount: 0,
  addedRanges: [],
  exact: true,
  ...overrides,
});

export const OLD_ID = 'a'.repeat(40);
export const NEW_ID = 'b'.repeat(40);

export const createAdded = (overrides: Partial<AddedChange> = {}): AddedChange => ({
  status: 'added',
  path: 'src/new.ts',
  newMode: '100644',
  newId: NEW_ID,
  diff: createFileDiff(),
  ...overrides,
});

export const createDeleted = (overrides: Partial<DeletedChange> = {}): DeletedChange => ({
  status: 'deleted',
  path: 'src/gone.ts',
  oldMode: '100644',
  oldId: OLD_ID,
  diff: createFileDiff(),
  ...overrides,
});

export const createModified = (overrides: Partial<ModifiedChange> = {}): ModifiedChange => ({
  status: 'modified',
  path: 'src/edit.ts',
  oldMode: '100644',
  newMode: '100644',
  oldId: OLD_ID,
  newId: NEW_ID,
  diff: createFileDiff(),
  ...overrides,
});

export const createRenamed = (overrides: Partial<RenamedChange> = {}): RenamedChange => ({
  status: 'renamed',
  path: 'src/after.ts',
  oldPath: 'src/before.ts',
  similarity: 90,
  oldMode: '100644',
  newMode: '100644',
  oldId: OLD_ID,
  newId: NEW_ID,
  diff: createFileDiff(),
  ...overrides,
});
