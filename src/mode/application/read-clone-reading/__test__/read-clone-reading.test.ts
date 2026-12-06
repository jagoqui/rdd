import { readCloneReading } from '#mode/application/read-clone-reading/read-clone-reading.ts';
import { cloneSettingOf } from '#mode/domain/clone-override/clone-setting-of/clone-setting-of.ts';
import { createModePortsMock } from '#testing/mocks/mode-ports.mock.ts';

vi.mock('#mode/domain/clone-override/clone-setting-of/clone-setting-of.ts');

describe('readCloneReading', () => {
  it('reads the head of the worktree clone and projects it as a level setting', async () => {
    const { clone } = createModePortsMock();
    vi.mocked(cloneSettingOf).mockReturnValue({ clone: 'off', revision: 'r' });

    await expect(readCloneReading(clone, '/w')).resolves.toEqual({ clone: 'off', revision: 'r' });
    expect(clone.readHead).toHaveBeenCalledWith('/w');
    expect(cloneSettingOf).toHaveBeenCalledWith({ kind: 'empty' });
  });

  it('counts an unreadable clone level as invalid, which is OFF', async () => {
    const { clone } = createModePortsMock();
    clone.readHead.mockRejectedValue(new Error('EACCES'));

    await expect(readCloneReading(clone, '/w')).resolves.toEqual({ clone: 'invalid' });
  });
});
