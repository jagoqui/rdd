import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { parseCommitTree } from '#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';

vi.mock('#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts');

describe('readCommitTree', () => {
  it('returns the tree of the commit object', async () => {
    const objects = createObjectDatabaseMock();
    const commit = { type: 'commit' as const, content: new Uint8Array([1]) };
    objects.read.mockResolvedValue(commit);
    vi.mocked(parseCommitTree).mockReturnValue('tree-oid');

    await expect(readCommitTree(objects, 'c1')).resolves.toBe('tree-oid');
    expect(objects.read).toHaveBeenCalledWith('c1');
    expect(parseCommitTree).toHaveBeenCalledWith(commit);
  });

  it('fails when the object is not a commit', async () => {
    vi.mocked(parseCommitTree).mockReturnValue(undefined);

    await expect(readCommitTree(createObjectDatabaseMock(), 'c1')).rejects.toThrow('object c1 is not a commit');
  });
});
