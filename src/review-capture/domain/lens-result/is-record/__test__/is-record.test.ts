import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';

describe('isRecord', () => {
  it.each([{}, { a: 1 }, Object.create(null)])('accepts the plain object %j', (value) => {
    expect(isRecord(value)).toBe(true);
  });

  it.each([null, undefined, [], [1], 'text', 3, true])('rejects %j', (value) => {
    expect(isRecord(value)).toBe(false);
  });
});
