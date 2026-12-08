import { buildTree } from '#snapshot/domain/candidate-tree/build-tree/build-tree.ts';
import { encodeTree } from '#snapshot/domain/git-object/encode-tree/encode-tree.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';
import { hashObject } from '#snapshot/domain/git-object/hash-object/hash-object.ts';

vi.mock('#snapshot/domain/git-object/encode-tree/encode-tree.ts');
vi.mock('#snapshot/domain/git-object/hash-object/hash-object.ts');

const describeEntries = (entries: ReadonlyArray<TreeEntry>): string =>
  entries.map((entry) => `${entry.mode.toString(8)}:${entry.name}:${entry.oid}`).join(',');

describe('buildTree', () => {
  beforeEach(() => {
    vi.mocked(encodeTree).mockImplementation((entries) => new TextEncoder().encode(describeEntries(entries)));
    vi.mocked(hashObject).mockImplementation((_, content) => `tree(${new TextDecoder().decode(content)})`);
  });

  it('builds one tree per directory, children before their parent', () => {
    const built = buildTree([
      { path: 'a/b/c.txt', mode: 0o100644, oid: 'c', skipWorktree: false },
      { path: 'a/d.txt', mode: 0o100755, oid: 'd', skipWorktree: false },
      { path: 'e', mode: 0o160000, oid: 'e', skipWorktree: true },
    ]);

    const leaf = 'tree(100644:c.txt:c)';
    const middle = `tree(100755:d.txt:d,40000:b:${leaf})`;
    expect(built.oid).toBe(`tree(160000:e:e,40000:a:${middle})`);
    expect([...built.trees.keys()]).toEqual([leaf, middle, built.oid]);
    expect(hashObject).toHaveBeenCalledWith('tree', expect.any(Uint8Array));
  });

  it('builds the empty tree when there are no entries', () => {
    const built = buildTree([]);

    expect(built.oid).toBe('tree()');
    expect(built.trees.size).toBe(1);
  });
});
