import { readCheckinSettings } from '#snapshot/domain/git-config/read-checkin-settings/read-checkin-settings.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';

describe('readCheckinSettings', () => {
  it('uses the git defaults when nothing is configured', () => {
    expect(readCheckinSettings(createGitConfig())).toEqual({
      autocrlf: 'false',
      trustFileMode: true,
      symlinks: true,
      trustCtime: true,
    });
  });

  it('reads core.autocrlf=input, true and the other core flags', () => {
    expect(readCheckinSettings(createGitConfig({ 'core.autocrlf': 'INPUT' })).autocrlf).toBe('input');
    const settings = readCheckinSettings(
      createGitConfig({
        'core.autocrlf': 'true',
        'core.filemode': 'false',
        'core.symlinks': 'false',
        'core.trustctime': 'false',
      }),
    );

    expect(settings).toEqual({ autocrlf: 'true', trustFileMode: false, symlinks: false, trustCtime: false });
  });
});
