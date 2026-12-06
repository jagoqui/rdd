import { changeGlobalMode } from '#mode/application/change-global-mode/change-global-mode.use-case.ts';
import { readModeStatus } from '#mode/application/read-mode-status/read-mode-status.use-case.ts';
import { createModePortsMock, FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';
import { createModeStatusFixture } from '#testing/mocks/mode-status.mock.ts';

vi.mock('#mode/application/read-mode-status/read-mode-status.use-case.ts');

describe('changeGlobalMode', () => {
  it.each(['on', 'off'] as const)('records %s with the clock time and reports the fresh status', async (mode) => {
    const ports = createModePortsMock();
    const status = createModeStatusFixture({ global: mode });
    vi.mocked(readModeStatus).mockResolvedValue(status);

    await expect(changeGlobalMode(ports, '/w', mode)).resolves.toEqual({ outcome: 'applied', status });
    expect(ports.global.write).toHaveBeenCalledWith(mode, FIXED_NOW);
    expect(readModeStatus).toHaveBeenCalledWith(ports, '/w');
    expect(ports.global.write.mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(readModeStatus).mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('never writes the workspace or clone levels', async () => {
    const ports = createModePortsMock();

    await changeGlobalMode(ports, '/w', 'off');

    expect(ports.clone.publish).not.toHaveBeenCalled();
  });

  it.each(['on', 'off'] as const)(
    'refuses %s without writing while RDD_ENABLED decides the global level',
    async (mode) => {
      const ports = createModePortsMock();
      ports.global.isSetByEnvironment.mockReturnValue(true);
      const status = createModeStatusFixture({ global: 'off' });
      vi.mocked(readModeStatus).mockResolvedValue(status);

      await expect(changeGlobalMode(ports, '/w', mode)).resolves.toEqual({
        outcome: 'refused',
        reason: 'global_mode_set_by_environment',
        status,
      });
      expect(ports.global.write).not.toHaveBeenCalled();
    },
  );
});
