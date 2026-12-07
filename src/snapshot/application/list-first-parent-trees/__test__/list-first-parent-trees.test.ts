import { listFirstParentTrees } from '#snapshot/application/list-first-parent-trees/list-first-parent-trees.ts';
import { parseCommitFirstParent } from '#snapshot/domain/git-object/parse-commit-first-parent/parse-commit-first-parent.ts';
import { parseCommitTree } from '#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';

vi.mock('#snapshot/domain/git-object/parse-commit-first-parent/parse-commit-first-parent.ts');
vi.mock('#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts');

const chain = (parents: Readonly<Record<string, string | undefined>>) => {
  const objects = createObjectDatabaseMock();
  objects.read.mockImplementation(async (oid) => ({ type: 'commit', content: new TextEncoder().encode(oid) }));
  vi.mocked(parseCommitFirstParent).mockImplementation(({ content }) => parents[new TextDecoder().decode(content)]);
  vi.mocked(parseCommitTree).mockImplementation(({ content }) => `tree-of-${new TextDecoder().decode(content)}`);
  return objects;
};

describe('listFirstParentTrees', () => {
  it('lists the trees of the ancestors of the head commit, newest first, without the head itself', async () => {
    const objects = chain({ head: 'c2', c2: 'c1', c1: undefined });

    await expect(listFirstParentTrees(objects, 'head', 64)).resolves.toEqual(['tree-of-c2', 'tree-of-c1']);
  });

  it('yields nothing for a head commit without parent', async () => {
    const objects = chain({ head: undefined });

    await expect(listFirstParentTrees(objects, 'head', 64)).resolves.toEqual([]);
    expect(objects.read).toHaveBeenCalledTimes(1);
  });

  it('stops at the window limit', async () => {
    const objects = chain({ head: 'c3', c3: 'c2', c2: 'c1', c1: 'c0', c0: undefined });

    await expect(listFirstParentTrees(objects, 'head', 2)).resolves.toEqual(['tree-of-c3', 'tree-of-c2']);
  });

  it('fails when an ancestor is not a commit', async () => {
    const objects = chain({ head: 'c1', c1: undefined });
    vi.mocked(parseCommitTree).mockReturnValue(undefined);

    await expect(listFirstParentTrees(objects, 'head', 64)).rejects.toThrow('object c1 is not a commit');
  });
});
