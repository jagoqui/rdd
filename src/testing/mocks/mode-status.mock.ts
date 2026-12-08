import type { ModeDecision, ModeLevelsReport, RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';

type StatusOverrides = Partial<ModeLevelsReport> &
  (ModeDecision | { readonly effective?: never; readonly source?: never });

export const createModeStatusFixture = (overrides: StatusOverrides = {}): RddModeStatus => ({
  schema: 'rdd.rdd-mode-status/v1',
  global: '',
  workspace: '',
  clone: '',
  effective: 'on',
  source: 'default',
  ...overrides,
});
