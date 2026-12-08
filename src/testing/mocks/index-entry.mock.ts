import type { IndexEntry } from '#snapshot/domain/git-index/git-index.model.ts';

export const createIndexEntry = (overrides: Partial<IndexEntry> = {}): IndexEntry => ({
  path: 'file.txt',
  oid: 'a'.repeat(40),
  mode: 0o100644,
  stage: 0,
  assumeValid: false,
  skipWorktree: false,
  intentToAdd: false,
  size: 10,
  ino: 1,
  uid: 1000,
  gid: 1000,
  dev: 2,
  mtimeSec: 100,
  mtimeNsec: 5,
  ctimeSec: 100,
  ctimeNsec: 5,
  ...overrides,
});
