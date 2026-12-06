import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { gateModeOperation } from '#mode/domain/mode-gate/gate-mode-operation/gate-mode-operation.ts';
import { createModePortsMock } from '#testing/mocks/mode-ports.mock.ts';
import { createModeStatusFixture } from '#testing/mocks/mode-status.mock.ts';

vi.mock('#mode/application/read-mode-status/read-mode-status.use-case.ts');
vi.mock('#mode/domain/mode-gate/gate-mode-operation/gate-mode-operation.ts');

describe('authorizeModeOperation', () => {
  it('re-reads the mode of the target worktree on every operation and gates it', async () => {
    const ports = createModePortsMock();
    const on = createModeStatusFixture();
    const off = createModeStatusFixture({ global: 'off', effective: 'off', source: 'global' });
    vi.mocked(readModeStatus).mockResolvedValueOnce(on).mockResolvedValueOnce(off);
    vi.mocked(gateModeOperation).mockImplementation((status) => ({ allowed: true, status }));

    await expect(authorizeModeOperation(ports, '/target', 'mutate')).resolves.toEqual({ allowed: true, status: on });
    await expect(authorizeModeOperation(ports, '/target', 'mutate')).resolves.toEqual({ allowed: true, status: off });
    expect(readModeStatus).toHaveBeenCalledWith(ports, '/target');
    expect(gateModeOperation).toHaveBeenLastCalledWith(off, 'mutate');
  });
});
