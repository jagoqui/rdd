import { createLocalCloneModeStore } from '#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.adapter.ts';
import { createLocalGlobalModeSettings } from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.adapter.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import { createLocalWorkspaceModeSettings } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.adapter.ts';
import { createModePortsMock } from '#testing/mocks/mode-ports.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.adapter.ts');
vi.mock('#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.adapter.ts');
vi.mock('#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.adapter.ts');

describe('createLocalModePorts', () => {
  it('composes the local adapters of every mode level with the injected clock', () => {
    const { global, workspace, clone, clock } = createModePortsMock();
    vi.mocked(createLocalGlobalModeSettings).mockReturnValue(global);
    vi.mocked(createLocalWorkspaceModeSettings).mockReturnValue(workspace);
    vi.mocked(createLocalCloneModeStore).mockReturnValue(clone);
    const fs = createRepositoryFsMock();
    const writer = { writeFileExclusive: vi.fn() };
    const env = { RDD_ENABLED: 'on' };

    const ports = createLocalModePorts({ fs, writer, env, homeDir: '/home/u', settingsDir: 'conf', clock });

    expect(ports).toEqual({ global, workspace, clone, clock });
    expect(createLocalGlobalModeSettings).toHaveBeenCalledWith({ fs, env, homeDir: '/home/u' });
    expect(createLocalWorkspaceModeSettings).toHaveBeenCalledWith({ fs, settingsDir: 'conf' });
    expect(createLocalCloneModeStore).toHaveBeenCalledWith({ fs, writer });
  });

  it('leaves the default settings folder to the workspace adapter', () => {
    const { clock } = createModePortsMock();
    const fs = createRepositoryFsMock();

    createLocalModePorts({ fs, writer: { writeFileExclusive: vi.fn() }, env: {}, homeDir: '/h', clock });

    expect(createLocalWorkspaceModeSettings).toHaveBeenCalledWith({ fs });
  });
});
