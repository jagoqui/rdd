import { readCloneReading } from '#mode/application/read-clone-reading/read-clone-reading.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { resolveModeStatus } from '#mode/domain/mode-status/resolve-mode-status/resolve-mode-status.ts';
import { createModePortsMock } from '#testing/mocks/mode-ports.mock.ts';
import { createModeStatusFixture } from '#testing/mocks/mode-status.mock.ts';

vi.mock('#mode/application/read-clone-reading/read-clone-reading.ts');
vi.mock('#mode/domain/mode-status/resolve-mode-status/resolve-mode-status.ts');

const status = createModeStatusFixture();

describe('readModeStatus', () => {
  beforeEach(() => {
    vi.mocked(resolveModeStatus).mockReturnValue(status);
    vi.mocked(readCloneReading).mockResolvedValue({ clone: 'off', revision: 'r' });
  });

  it('combines the global, workspace and clone levels of the target worktree', async () => {
    const ports = createModePortsMock();
    ports.global.read.mockResolvedValue('on');
    ports.workspace.read.mockResolvedValue('on');

    await expect(readModeStatus(ports, '/target')).resolves.toBe(status);
    expect(ports.workspace.read).toHaveBeenCalledWith('/target');
    expect(readCloneReading).toHaveBeenCalledWith(ports.clone, '/target');
    expect(resolveModeStatus).toHaveBeenCalledWith({ global: 'on', workspace: 'on', clone: 'off', revision: 'r' });
  });

  it.each([
    ['off', () => Promise.resolve('off' as const), 'off'],
    ['unreadable', () => Promise.reject(new Error('EACCES')), 'invalid'],
  ])('does not read the other levels when the global level is %s', async (_, read, global) => {
    const ports = createModePortsMock();
    ports.global.read.mockImplementation(read);

    await readModeStatus(ports, '/target');

    expect(resolveModeStatus).toHaveBeenCalledWith({ global, workspace: 'unset', clone: 'unset' });
    expect(ports.workspace.read).not.toHaveBeenCalled();
    expect(readCloneReading).not.toHaveBeenCalled();
  });

  it('counts an unreadable workspace level as invalid, which is OFF', async () => {
    const ports = createModePortsMock();
    ports.workspace.read.mockRejectedValue(new Error('EIO'));

    await readModeStatus(ports, '/target');

    expect(resolveModeStatus).toHaveBeenCalledWith(expect.objectContaining({ workspace: 'invalid' }));
  });

  it('reads every level again on each call instead of caching', async () => {
    const ports = createModePortsMock();
    ports.workspace.read.mockResolvedValueOnce('on').mockResolvedValueOnce('off');

    await readModeStatus(ports, '/target');
    await readModeStatus(ports, '/target');

    expect(ports.global.read).toHaveBeenCalledTimes(2);
    expect(vi.mocked(resolveModeStatus).mock.calls.map(([levels]) => levels.workspace)).toEqual(['on', 'off']);
  });
});
