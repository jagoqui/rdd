import { trimLeadingBlockComments } from '#assessment/domain/passive-content/trim-leading-block-comments/trim-leading-block-comments.ts';

describe('trimLeadingBlockComments', () => {
  it.each([
    ['plain prose', 'plain prose'],
    ['/* c */ import x', 'import x'],
    ['/* a */ /* b */   import x', 'import x'],
    ['/**/import x', 'import x'],
    ['/* open import x', '/* open import x'],
    ['/* c */', ''],
    ['text /* c */ import x', 'text /* c */ import x'],
  ])('trims the leading comments of %j to %j', (value, expected) => {
    expect(trimLeadingBlockComments(value)).toBe(expected);
  });
});
