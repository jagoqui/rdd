import { parseEscalation } from '#review-state/domain/review-state/parse-escalation/parse-escalation.ts';

const valid = { item: 3, id: 'security-sink', reason: 'touches the auth boundary' };

describe('parseEscalation', () => {
  it('parses the item, id and reason', () => {
    expect(parseEscalation({ ...valid, extra: true })).toEqual(valid);
  });

  it.each([
    ['not an object', 'text'],
    ['a fractional item', { ...valid, item: 1.5 }],
    ['a negative item', { ...valid, item: -1 }],
    ['a text item', { ...valid, item: '3' }],
    ['a missing id', { ...valid, id: undefined }],
    ['a non-text reason', { ...valid, reason: 2 }],
  ])('rejects %s', (_label, value) => {
    expect(parseEscalation(value)).toBeUndefined();
  });
});
