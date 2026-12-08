import { parseCommitFirstParent } from '#snapshot/domain/git-object/parse-commit-first-parent/parse-commit-first-parent.ts';

const FIRST = 'ab'.repeat(20);
const SECOND = 'cd'.repeat(20);
const encode = (text: string): Uint8Array => new TextEncoder().encode(text);

describe('parseCommitFirstParent', () => {
  it('returns the first parent line of a commit', () => {
    const content = encode(`tree ${'ee'.repeat(20)}\nparent ${FIRST}\nauthor x\n\nmessage\n`);

    expect(parseCommitFirstParent({ type: 'commit', content })).toBe(FIRST);
  });

  it('ignores the second parent of a merge commit', () => {
    const content = encode(`tree ${'ee'.repeat(20)}\nparent ${FIRST}\nparent ${SECOND}\nauthor x\n`);

    expect(parseCommitFirstParent({ type: 'commit', content })).toBe(FIRST);
  });

  it('returns undefined for a root commit', () => {
    expect(parseCommitFirstParent({ type: 'commit', content: encode(`tree ${FIRST}\nauthor x\n`) })).toBeUndefined();
  });

  it('does not read a parent line out of the commit message', () => {
    const content = encode(`tree ${FIRST}\nauthor x\n\nparent ${SECOND}\n`);

    expect(parseCommitFirstParent({ type: 'commit', content })).toBeUndefined();
  });

  it('returns undefined for any other object type', () => {
    expect(parseCommitFirstParent({ type: 'tree', content: encode(`parent ${FIRST}\n`) })).toBeUndefined();
  });
});
