import { refreshDirectory } from '#snapshot/application/refresh-entry/refresh-directory/refresh-directory.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { createIndexEntry } from '#testing/mocks/index-entry.mock.ts';
import { createRefreshContext } from '#testing/mocks/refresh-context.mock.ts';

vi.mock('#snapshot/application/resolve-head-commit/resolve-head-commit.ts');

const gitlink = createIndexEntry({ path: 'mod', mode: 0o160000, oid: 'old' });

describe('refreshDirectory', () => {
  it('turns a directory with a resolvable nested HEAD into a gitlink', async () => {
    const { context, layoutReader, fs, objects } = createRefreshContext();
    layoutReader.resolveGitDir.mockResolvedValue('/repo/mod/.git');
    layoutReader.resolveCommonDir.mockResolvedValue('/repo/mod/.git/common');
    vi.mocked(resolveHeadCommit).mockResolvedValue('new');

    await expect(refreshDirectory(context, 'mod', '/repo/mod', undefined)).resolves.toEqual({
      path: 'mod',
      mode: 0o160000,
      oid: 'new',
      skipWorktree: false,
    });
    expect(resolveHeadCommit).toHaveBeenCalledWith(fs, objects, '/repo/mod/.git', '/repo/mod/.git/common');
  });

  it('drops a plain directory that was not a gitlink', async () => {
    const { context } = createRefreshContext();

    await expect(refreshDirectory(context, 'dir', '/repo/dir', createIndexEntry())).resolves.toBeUndefined();
    expect(resolveHeadCommit).not.toHaveBeenCalled();
  });

  it('keeps the old oid of a gitlink whose HEAD no longer resolves', async () => {
    const { context, layoutReader } = createRefreshContext();
    layoutReader.resolveGitDir.mockResolvedValue('/repo/mod/.git');
    vi.mocked(resolveHeadCommit).mockResolvedValue(undefined);

    await expect(refreshDirectory(context, 'mod', '/repo/mod', gitlink)).resolves.toMatchObject({ oid: 'old' });
  });

  it('moves a gitlink to its current HEAD', async () => {
    const { context, layoutReader } = createRefreshContext();
    layoutReader.resolveGitDir.mockResolvedValue('/repo/mod/.git');
    vi.mocked(resolveHeadCommit).mockResolvedValue('new');

    await expect(refreshDirectory(context, 'mod', '/repo/mod', gitlink)).resolves.toMatchObject({ oid: 'new' });
  });
});
