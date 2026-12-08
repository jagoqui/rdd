import { assertSupportedObjectFormat } from '#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';

describe('assertSupportedObjectFormat', () => {
  it('accepts the default and an explicit SHA-1 object format', () => {
    expect(() => assertSupportedObjectFormat(createGitConfig())).not.toThrow();
    expect(() => assertSupportedObjectFormat(createGitConfig({ 'extensions.objectFormat': 'SHA1' }))).not.toThrow();
  });

  it('refuses SHA-256 repositories', () => {
    expect(() => assertSupportedObjectFormat(createGitConfig({ 'extensions.objectFormat': 'sha256' }))).toThrow(
      expect.objectContaining({ feature: 'object-format', detail: 'sha256' }),
    );
  });
});
