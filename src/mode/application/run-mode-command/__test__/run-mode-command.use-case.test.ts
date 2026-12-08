import { changeCloneMode } from '#mode/application/change-clone-mode/change-clone-mode.use-case.ts';
import { changeGlobalMode } from '#mode/application/change-global-mode/change-global-mode.use-case.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { runModeCommand } from '#mode/application/run-mode-command/run-mode-command.use-case.ts';
import { createModePortsMock } from '#testing/mocks/mode-ports.mock.ts';
import { createModeStatusFixture } from '#testing/mocks/mode-status.mock.ts';

vi.mock('#mode/application/change-clone-mode/change-clone-mode.use-case.ts');
vi.mock('#mode/application/change-global-mode/change-global-mode.use-case.ts');
vi.mock('#mode/application/read-mode-status/read-mode-status.use-case.ts');

const status = createModeStatusFixture();
const applied = { outcome: 'applied', status } as const;

describe('runModeCommand', () => {
  it('reports the status without writing any level', async () => {
    const ports = createModePortsMock();
    vi.mocked(readModeStatus).mockResolvedValue(status);

    await expect(runModeCommand(ports, '/w', { action: 'status' })).resolves.toEqual({ outcome: 'reported', status });
    expect(readModeStatus).toHaveBeenCalledWith(ports, '/w');
    expect(changeGlobalMode).not.toHaveBeenCalled();
    expect(changeCloneMode).not.toHaveBeenCalled();
  });

  it.each([
    ['enable', 'on'],
    ['disable', 'off'],
  ] as const)('%s --scope global writes %s at the global level', async (action, mode) => {
    const ports = createModePortsMock();
    vi.mocked(changeGlobalMode).mockResolvedValue(applied);

    await expect(runModeCommand(ports, '/w', { action, scope: 'global' })).resolves.toBe(applied);
    expect(changeGlobalMode).toHaveBeenCalledWith(ports, '/w', mode);
  });

  it('routes --scope clone with its expected revision to the clone override', async () => {
    const ports = createModePortsMock();
    vi.mocked(changeCloneMode).mockResolvedValue(applied);
    const command = { action: 'disable', scope: 'clone', expectedRevision: 'rev' } as const;

    await expect(runModeCommand(ports, '/w', command)).resolves.toBe(applied);
    expect(changeCloneMode).toHaveBeenCalledWith(ports, '/w', command);
  });
});
