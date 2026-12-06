import type { FileStat } from '#snapshot/domain/file-stat/file-stat.model.ts';

export const createFileStat = (overrides: Partial<FileStat> = {}): FileStat => ({
  kind: 'file',
  mode: 0o100644,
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
