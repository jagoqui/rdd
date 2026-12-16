import { reviewerKeyFilePath } from '#reviewer-backend/infrastructure/file-credential-store/reviewer-key-file-path.ts';

describe('reviewerKeyFilePath', () => {
  it('uses an absolute XDG_CONFIG_HOME', () => {
    expect(reviewerKeyFilePath({ XDG_CONFIG_HOME: '/xdg' }, '/home/u')).toBe('/xdg/rdd-mcp/reviewer-api-key');
  });

  it.each([undefined, '', 'relative/dir'])('falls back to ~/.config for %j', (xdg) => {
    expect(reviewerKeyFilePath({ XDG_CONFIG_HOME: xdg }, '/home/u')).toBe('/home/u/.config/rdd-mcp/reviewer-api-key');
  });
});
