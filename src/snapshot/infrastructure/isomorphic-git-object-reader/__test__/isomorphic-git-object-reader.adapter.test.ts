import { type PromiseFsClient, readObject, resolveRef } from 'isomorphic-git';
import { toIsomorphicGitFs } from '#snapshot/infrastructure/isomorphic-git-fs/isomorphic-git-fs.adapter.ts';
import { createIsomorphicGitObjectReader } from '#snapshot/infrastructure/isomorphic-git-object-reader/isomorphic-git-object-reader.adapter.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('isomorphic-git');
vi.mock('#snapshot/infrastructure/isomorphic-git-fs/isomorphic-git-fs.adapter.ts');

const isomorphicFs: PromiseFsClient = {
  promises: {
    readFile: vi.fn(),
    writeFile: vi.fn(),
    unlink: vi.fn(),
    readdir: vi.fn(),
    mkdir: vi.fn(),
    rmdir: vi.fn(),
    stat: vi.fn(),
    lstat: vi.fn(),
  },
};

describe('createIsomorphicGitObjectReader', () => {
  beforeEach(() => {
    vi.mocked(toIsomorphicGitFs).mockReturnValue(isomorphicFs);
  });

  it('reads raw object content from the common dir with a shared cache', async () => {
    const content = new Uint8Array([1]);
    vi.mocked(readObject).mockResolvedValue({ oid: 'o', type: 'blob', format: 'content', object: content });
    const reader = createIsomorphicGitObjectReader(createRepositoryFsMock(), '/common');

    await expect(reader.read('o')).resolves.toEqual({ type: 'blob', content });
    await reader.read('o');

    const [first, second] = vi.mocked(readObject).mock.calls;
    expect(first?.[0]).toMatchObject({ fs: isomorphicFs, gitdir: '/common', oid: 'o', format: 'content' });
    expect(first?.[0].cache).toBe(second?.[0].cache);
  });

  it('rejects objects that are not returned as raw content', async () => {
    vi.mocked(readObject).mockResolvedValue({ oid: 'o', type: 'wrapped', format: 'wrapped', object: new Uint8Array() });

    await expect(createIsomorphicGitObjectReader(createRepositoryFsMock(), '/c').read('o')).rejects.toThrow(
      'object o was not returned as raw content',
    );
  });

  it('resolves refs and answers undefined for missing ones', async () => {
    const reader = createIsomorphicGitObjectReader(createRepositoryFsMock(), '/c');
    vi.mocked(resolveRef)
      .mockResolvedValueOnce('oid')
      .mockRejectedValueOnce(Object.assign(new Error('missing'), { code: 'NotFoundError' }))
      .mockRejectedValueOnce(new Error('corrupt'));

    await expect(reader.resolveRef('/git', 'HEAD')).resolves.toBe('oid');
    await expect(reader.resolveRef('/git', 'refs/heads/x')).resolves.toBeUndefined();
    await expect(reader.resolveRef('/git', 'refs/heads/y')).rejects.toThrow('corrupt');
    expect(resolveRef).toHaveBeenCalledWith({ fs: isomorphicFs, gitdir: '/git', ref: 'HEAD' });
  });
});
