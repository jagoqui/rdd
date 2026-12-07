import { isSettingsRecord } from '#reviewer-backend/domain/reviewer-settings/is-settings-record/is-settings-record.ts';

describe('isSettingsRecord', () => {
  it.each([{}, { a: 1 }])('accepts the plain object %j', (value) => {
    expect(isSettingsRecord(value)).toBe(true);
  });

  it.each([null, undefined, [], ['a'], 'text', 1, true])('rejects %j', (value) => {
    expect(isSettingsRecord(value)).toBe(false);
  });
});
