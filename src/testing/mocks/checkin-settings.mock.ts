import type { CheckinSettings } from '#snapshot/domain/git-config/git-config.model.ts';

export const createCheckinSettings = (overrides: Partial<CheckinSettings> = {}): CheckinSettings => ({
  autocrlf: 'false',
  trustFileMode: true,
  symlinks: true,
  trustCtime: true,
  ...overrides,
});
