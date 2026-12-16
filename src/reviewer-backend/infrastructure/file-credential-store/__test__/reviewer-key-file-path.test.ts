import { reviewerKeyFilePath } from '#reviewer-backend/infrastructure/file-credential-store/reviewer-key-file-path.ts';

// Linux-only store: it relies on POSIX mode bits and '/' separated paths, neither of which Windows provides.
describe.skipIf(process.platform === 'win32')('reviewerKeyFilePath', () => {
  it('uses an absolute XDG_CONFIG_HOME', () => {
    expect(reviewerKeyFilePath({ XDG_CONFIG_HOME: '/xdg' }, '/home/u')).toBe('/xdg/rdd-mcp/reviewer-api-key');
  });

  it.each([undefined, '', 'relative/dir'])('falls back to ~/.config for %j', (xdg) => {
    expect(reviewerKeyFilePath({ XDG_CONFIG_HOME: xdg }, '/home/u')).toBe('/home/u/.config/rdd-mcp/reviewer-api-key');
  });
});
