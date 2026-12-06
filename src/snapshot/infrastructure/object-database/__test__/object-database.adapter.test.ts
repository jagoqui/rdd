import { join } from 'node:path';

import { decodeTree } from '#snapshot/domain/git-object/decode-tree/decode-tree.ts';
import { createIsomorphicGitObjectReader } from '#snapshot/infrastructure/isomorphic-git-object-reader/isomorphic-git-object-reader.adapter.ts';
import { createLooseObjectStore } from '#snapshot/infrastructure/loose-object-store/loose-object-store.adapter.ts';
import { createObjectDatabase } from '#snapshot/infrastructure/object-database/object-database.adapter.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-object/decode-tree/decode-tree.ts');
vi.mock('#snapshot/infrastructure/isomorphic-git-object-reader/isomorphic-git-object-reader.adapter.ts');
vi.mock('#snapshot/infrastructure/loose-object-store/loose-object-store.adapter.ts');

const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
const tree = { type: 'tree' as const, content: new Uint8Array([1]) };

const setup = () => {
  const store = { read: vi.fn(), write: vi.fn() };
  const repository = { read: vi.fn(), resolveRef: vi.fn() };
  vi.mocked(createLooseObjectStore).mockReturnValue(store);
  vi.mocked(createIsomorphicGitObjectReader).mockReturnValue(repository);
  const repoFs = createRepositoryFsMock();
  const stateFs = createRepositoryFsMock();
  return { store, repository, repoFs, stateFs, database: createObjectDatabase(repoFs, stateFs, '/common', 'ns') };
};

describe('createObjectDatabase', () => {
  it('opens the private store under <common-dir>/<ns>/objects on the state side and the repository on the read side', () => {
    const { repoFs, stateFs, store, repository, database } = setup();

    expect(createLooseObjectStore).toHaveBeenCalledWith(stateFs, join('/common', 'ns', 'objects'));
    expect(createIsomorphicGitObjectReader).toHaveBeenCalledWith(repoFs, '/common');
    expect(database.write).toBe(store.write);
    expect(database.resolveRef).toBe(repository.resolveRef);
  });

  it('answers the empty tree without any read', async () => {
    const { store, database } = setup();

    await expect(database.read(EMPTY_TREE)).resolves.toEqual({ type: 'tree', content: new Uint8Array() });
    expect(store.read).not.toHaveBeenCalled();
  });

  it('prefers the private store and falls back to the repository', async () => {
    const { store, repository, database } = setup();
    store.read.mockResolvedValueOnce(tree).mockResolvedValueOnce(undefined);
    repository.read.mockResolvedValue({ type: 'blob', content: new Uint8Array() });

    await expect(database.read('private')).resolves.toBe(tree);
    await expect(database.read('shared')).resolves.toMatchObject({ type: 'blob' });
    expect(repository.read).toHaveBeenCalledOnce();
  });

  it('decodes trees and rejects other object types', async () => {
    const { store, database } = setup();
    store.read.mockResolvedValueOnce(tree).mockResolvedValueOnce({ type: 'blob', content: new Uint8Array() });
    vi.mocked(decodeTree).mockReturnValue([{ name: 'a', mode: 0o100644, oid: 'x' }]);

    await expect(database.readTree('t')).resolves.toEqual([{ name: 'a', mode: 0o100644, oid: 'x' }]);
    expect(decodeTree).toHaveBeenCalledWith(tree.content);
    await expect(database.readTree('b')).rejects.toThrow('object b is a blob, not a tree');
  });
});
