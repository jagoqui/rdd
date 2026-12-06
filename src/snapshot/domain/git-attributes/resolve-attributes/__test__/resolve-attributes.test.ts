import type { AttributeRule } from '#snapshot/domain/git-attributes/git-attributes.model.ts';
import { resolveAttributes } from '#snapshot/domain/git-attributes/resolve-attributes/resolve-attributes.ts';

const rule = (pattern: RegExp, basenameOnly: boolean, assignments: AttributeRule['assignments']): AttributeRule => ({
  matcher: pattern,
  basenameOnly,
  assignments,
});

describe('resolveAttributes', () => {
  it('applies sources from lowest to highest priority, matching basenames or paths relative to the source', () => {
    const attributes = resolveAttributes('sub/dir/a.txt', [
      {
        base: '',
        rules: [
          rule(/^a\.txt$/, true, [
            ['text', true],
            ['eol', 'lf'],
          ]),
        ],
      },
      {
        base: 'sub',
        rules: [rule(/^dir\/a\.txt$/, false, [['text', false]]), rule(/^nope$/, true, [['diff', false]])],
      },
      { base: '', rules: [rule(/^sub\/dir\/a\.txt$/, false, [['eol', undefined]])] },
    ]);

    expect([...attributes]).toEqual([['text', false]]);
  });

  it('returns no attributes when nothing matches', () => {
    expect(resolveAttributes('a.txt', [{ base: '', rules: [rule(/^b$/, true, [['text', true]])] }]).size).toBe(0);
  });
});
