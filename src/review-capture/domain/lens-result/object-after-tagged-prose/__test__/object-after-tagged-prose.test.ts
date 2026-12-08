import { objectAfterTaggedProse } from '#review-capture/domain/lens-result/object-after-tagged-prose/object-after-tagged-prose.ts';

const RESULT = '{"findings":[],"evidence":["inspected the frozen candidate"]}';
const THINK = '<think>\nThe guarded block opens with `if err != nil {` in the diff.\n</think>\n';

describe('objectAfterTaggedProse', () => {
  it.each(['[1,2]', '3', 'prose only', ''])(
    'returns nothing when the text after the tag is %j, not an object',
    (tail) => {
      const raw = `${THINK}${tail}`;

      expect(objectAfterTaggedProse(raw, raw.length)).toBeUndefined();
    },
  );

  it('returns the complete object that follows a leading tagged prose block', () => {
    const raw = `${THINK}${RESULT}\n`;

    expect(objectAfterTaggedProse(raw, raw.indexOf('{'))).toEqual({
      findings: [],
      evidence: ['inspected the frozen candidate'],
    });
  });

  it('accepts leading whitespace before the tag', () => {
    const raw = `\n  ${THINK}${RESULT}`;

    expect(objectAfterTaggedProse(raw, raw.indexOf('{'))).toBeDefined();
  });

  it('does not promote a nested result from a malformed wrapper after the block', () => {
    const raw = `${THINK}{"wrapper":!,"result":{"findings":[],"evidence":[]}`;

    expect(objectAfterTaggedProse(raw, raw.indexOf('{', THINK.length))).toBeUndefined();
  });

  it.each([
    ['text without a leading tag', `plain ${RESULT}`],
    ['a tag that is never closed with >', '<think'],
    ['an empty tag', `<>x</>${RESULT}`],
    ['a tag with a non lowercase name', `<Think>x</Think>${RESULT}`],
    ['a block that is never closed', `<think>x ${RESULT}`],
    ['an empty remainder after the block', '<think>x</think>   '],
    ['a remainder that is not an object', '<think>x</think>[1]'],
    ['an empty input', ''],
  ])('returns nothing for %s', (_name, raw) => {
    expect(objectAfterTaggedProse(raw, 0)).toBeUndefined();
  });

  it('returns nothing when the unmatched brace is outside the leading prose block', () => {
    const raw = `<think>x</think>${RESULT}`;

    expect(objectAfterTaggedProse(raw, raw.length)).toBeUndefined();
  });

  it('returns nothing when the remainder is not valid JSON', () => {
    expect(objectAfterTaggedProse('<think>x {</think>{"a":', 8)).toBeUndefined();
  });
});
