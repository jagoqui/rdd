import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';

export const createDiffStat = (overrides: Partial<DiffStat> = {}): DiffStat => ({
  path: 'src/app.ts',
  additions: 1,
  deletions: 0,
  binary: false,
  generated: false,
  modeOnly: false,
  oldMode: 0o100644,
  newMode: 0o100644,
  ...overrides,
});
