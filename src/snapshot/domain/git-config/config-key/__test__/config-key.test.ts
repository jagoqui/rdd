import { configKey } from '#snapshot/domain/git-config/config-key/config-key.ts';

describe('configKey', () => {
  it('lowercases section and key but keeps the subsection case', () => {
    expect(configKey('Core', undefined, 'AutoCRLF')).toBe('core\u0001\u0001autocrlf');
    expect(configKey('Remote', 'Origin', 'URL')).toBe('remote\u0001Origin\u0001url');
  });
});
