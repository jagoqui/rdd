import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';

describe('isPlainRecord', () => {
  it.each([{}, { a: 1 }])('accepts the object %j', (value) => {
    expect(isPlainRecord(value)).toBe(true);
  });

  it.each([null, undefined, [], [1], 'text', 3, true])('refuses %j', (value) => {
    expect(isPlainRecord(value)).toBe(false);
  });
});
