import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { parseHead } from '#snapshot/domain/head/parse-head/parse-head.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/head/parse-head/parse-head.ts');

const fsWithHead = () => createRepositoryFsMock({ files: { '/git/HEAD': 'head text' } });

describe('resolveHeadCommit', () => {
  it('returns undefined when HEAD does not exist', async () => {
    await expect(
      resolveHeadCommit(createRepositoryFsMock(), createObjectDatabaseMock(), '/git', '/common'),
    ).resolves.toBeUndefined();
    expect(parseHead).not.toHaveBeenCalled();
  });

  it('returns the oid of a detached HEAD and nothing for an unknown one', async () => {
    vi.mocked(parseHead)
      .mockReturnValueOnce({ kind: 'commit', oid: 'c0ffee' })
      .mockReturnValueOnce({ kind: 'unknown' });

    await expect(resolveHeadCommit(fsWithHead(), createObjectDatabaseMock(), '/git', '/common')).resolves.toBe(
      'c0ffee',
    );
    await expect(
      resolveHeadCommit(fsWithHead(), createObjectDatabaseMock(), '/git', '/common'),
    ).resolves.toBeUndefined();
    expect(parseHead).toHaveBeenCalledWith('head text');
  });

  it('resolves shared refs in the common dir and per-worktree refs in the git dir', async () => {
    const refs = createObjectDatabaseMock();
    refs.resolveRef.mockResolvedValue('resolved');
    vi.mocked(parseHead)
      .mockReturnValueOnce({ kind: 'ref', ref: 'refs/heads/main', perWorktree: false })
      .mockReturnValueOnce({ kind: 'ref', ref: 'refs/bisect/bad', perWorktree: true });

    await expect(resolveHeadCommit(fsWithHead(), refs, '/git', '/common')).resolves.toBe('resolved');
    await resolveHeadCommit(fsWithHead(), refs, '/git', '/common');

    expect(refs.resolveRef.mock.calls).toEqual([
      ['/common', 'refs/heads/main'],
      ['/git', 'refs/bisect/bad'],
    ]);
  });
});
