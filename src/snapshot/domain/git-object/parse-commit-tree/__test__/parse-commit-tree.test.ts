import { parseCommitTree } from '#snapshot/domain/git-object/parse-commit-tree/parse-commit-tree.ts';

const TREE = 'ab'.repeat(20);
const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('parseCommitTree', () => {
  it('returns the tree line of a commit', () => {
    expect(parseCommitTree({ type: 'commit', content: encode(`tree ${TREE}\nauthor x\n`) })).toBe(TREE);
  });

  it('returns undefined for a commit without a tree line', () => {
    expect(parseCommitTree({ type: 'commit', content: encode('author x\n') })).toBeUndefined();
  });

  it('returns undefined for any other object type', () => {
    expect(parseCommitTree({ type: 'tree', content: encode(`tree ${TREE}\n`) })).toBeUndefined();
  });
});
