import { join } from 'node:path';

import { encodeGlobalState } from '#mode/domain/global-state/encode-global-state/encode-global-state.ts';
import { parseEnvMode } from '#mode/domain/global-state/parse-env-mode/parse-env-mode.ts';
import { parseGlobalState } from '#mode/domain/global-state/parse-global-state/parse-global-state.ts';
import { createLocalGlobalModeSettings } from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.adapter.ts';
import { FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#mode/domain/global-state/encode-global-state/encode-global-state.ts');
vi.mock('#mode/domain/global-state/parse-env-mode/parse-env-mode.ts');
vi.mock('#mode/domain/global-state/parse-global-state/parse-global-state.ts');

const STATE_PATH = join('/home/u', '.rdd', 'state.json');
const stored = new Uint8Array([1]);
const encoded = new Uint8Array([2]);

describe('createLocalGlobalModeSettings', () => {
  it('lets RDD_ENABLED decide the global level without reading the state file', async () => {
    const fs = createRepositoryFsMock();
    vi.mocked(parseEnvMode).mockReturnValue('off');
    const settings = createLocalGlobalModeSettings({ fs, env: { RDD_ENABLED: 'off' }, homeDir: '/home/u' });

    await expect(settings.read()).resolves.toBe('off');
    expect(parseEnvMode).toHaveBeenCalledWith('off');
    expect(fs.readFileIfExists).not.toHaveBeenCalled();
  });

  it('falls back to ~/.rdd/state.json when RDD_ENABLED has no value', async () => {
    const fs = createRepositoryFsMock({ files: { [STATE_PATH]: stored } });
    vi.mocked(parseEnvMode).mockReturnValue('unset');
    vi.mocked(parseGlobalState).mockReturnValue('on');

    await expect(createLocalGlobalModeSettings({ fs, env: {}, homeDir: '/home/u' }).read()).resolves.toBe('on');
    expect(parseEnvMode).toHaveBeenCalledWith(undefined);
    expect(parseGlobalState).toHaveBeenCalledWith(stored);
  });

  it('writes the encoded state atomically next to the previous one', async () => {
    const fs = createRepositoryFsMock({ files: { [STATE_PATH]: stored } });
    vi.mocked(encodeGlobalState).mockReturnValue(encoded);

    await createLocalGlobalModeSettings({ fs, env: {}, homeDir: '/home/u' }).write('off', FIXED_NOW);

    expect(encodeGlobalState).toHaveBeenCalledWith(stored, 'off', FIXED_NOW);
    expect(fs.mkdir).toHaveBeenCalledWith(join('/home/u', '.rdd'));
    expect(fs.writeFileAtomic).toHaveBeenCalledWith(STATE_PATH, encoded);
  });

  it.each([
    ['off', true],
    ['invalid', true],
    ['unset', false],
  ] as const)('reports an environment value of %s as decided by the environment: %s', (parsed, expected) => {
    vi.mocked(parseEnvMode).mockReturnValue(parsed);
    const settings = createLocalGlobalModeSettings({
      fs: createRepositoryFsMock(),
      env: { RDD_ENABLED: 'x' },
      homeDir: '/home/u',
    });

    expect(settings.isSetByEnvironment()).toBe(expected);
    expect(parseEnvMode).toHaveBeenCalledWith('x');
  });
});
