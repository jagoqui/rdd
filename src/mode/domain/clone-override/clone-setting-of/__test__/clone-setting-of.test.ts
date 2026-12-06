import { cloneSettingOf } from '#mode/domain/clone-override/clone-setting-of/clone-setting-of.ts';
import { createOverrideRecordFixture, REVISION_A } from '#testing/mocks/override-record.mock.ts';

describe('cloneSettingOf', () => {
  it('has no clone value outside a repository or without an override record', () => {
    expect(cloneSettingOf({ kind: 'no-repository' })).toEqual({ clone: 'unset' });
    expect(cloneSettingOf({ kind: 'empty' })).toEqual({ clone: 'unset' });
  });

  it('reports an off override with its revision, the compare-and-set token', () => {
    const record = createOverrideRecordFixture({ mode: 'off' });

    expect(cloneSettingOf({ kind: 'record', record })).toEqual({ clone: 'off', revision: REVISION_A });
  });

  it('reports an inherit override as no value, keeping its revision', () => {
    const record = createOverrideRecordFixture({ mode: 'inherit' });

    expect(cloneSettingOf({ kind: 'record', record })).toEqual({ clone: 'unset', revision: REVISION_A });
  });

  it('counts a corrupt head as invalid, which is OFF', () => {
    expect(cloneSettingOf({ kind: 'corrupt', generation: 4 })).toEqual({ clone: 'invalid' });
  });
});
