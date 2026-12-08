import { isDefined } from '#shared/domain/is-defined/is-defined.ts';

describe('isDefined', () => {
  it('keeps every value except undefined', () => {
    expect([0, '', null, undefined, false].filter(isDefined)).toEqual([0, '', null, false]);
  });
});
