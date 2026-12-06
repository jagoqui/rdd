import type { AutoCrlf } from '#snapshot/domain/eol/eol.model.ts';
import type { CheckinSettings, GitConfig } from '#snapshot/domain/git-config/git-config.model.ts';

const readAutoCrlf = (config: GitConfig): AutoCrlf => {
  if (config.get('core', 'autocrlf')?.toLowerCase() === 'input') {
    return 'input';
  }
  return config.getBool('core', 'autocrlf', false) ? 'true' : 'false';
};

export const readCheckinSettings = (config: GitConfig): CheckinSettings => ({
  autocrlf: readAutoCrlf(config),
  trustFileMode: config.getBool('core', 'filemode', true),
  symlinks: config.getBool('core', 'symlinks', true),
  trustCtime: config.getBool('core', 'trustctime', true),
});
