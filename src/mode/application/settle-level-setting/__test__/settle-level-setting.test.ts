import { settleLevelSetting } from '#mode/application/settle-level-setting/settle-level-setting.ts';

describe('settleLevelSetting', () => {
  it('passes a successful reading through', async () => {
    await expect(settleLevelSetting(Promise.resolve('on'))).resolves.toBe('on');
  });

  it('counts a failed reading as invalid, which is OFF', async () => {
    await expect(settleLevelSetting(Promise.reject(new Error('EACCES')))).resolves.toBe('invalid');
  });
});
