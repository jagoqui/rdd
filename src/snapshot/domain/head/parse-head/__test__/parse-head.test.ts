import { parseHead } from '#snapshot/domain/head/parse-head/parse-head.ts';

const OID = 'ab'.repeat(20);

describe('parseHead', () => {
  it('reads a detached HEAD as a commit', () => {
    expect(parseHead(`${OID}\n`)).toEqual({ kind: 'commit', oid: OID });
  });

  it('marks anything else that is not a symbolic ref as unknown', () => {
    expect(parseHead('garbage\n')).toEqual({ kind: 'unknown' });
  });

  it.each([
    ['ref: refs/heads/main\n', 'refs/heads/main', false],
    ['ref:refs/worktree/x', 'refs/worktree/x', true],
    ['ref: refs/bisect/bad', 'refs/bisect/bad', true],
    ['ref: refs/rewritten/a', 'refs/rewritten/a', true],
    ['ref: ORIG_HEAD', 'ORIG_HEAD', true],
  ])('reads %j as a ref and decides whether it lives in the per-worktree git dir', (text, ref, perWorktree) => {
    expect(parseHead(text)).toEqual({ kind: 'ref', ref, perWorktree });
  });
});
