import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createLocalGlobalModeSettings } from '#mode/infrastructure/local-global-mode-settings/local-global-mode-settings.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';

const sandbox = createGitSandbox();
const fs = createNodeRepositoryFs();

afterAll(() => sandbox.cleanup());

describe('local global mode settings on a real home directory', () => {
  it('records the global level in ~/.rdd/state.json and reads it back', async () => {
    const homeDir = sandbox.makeTempDir('rdd-mode-home-');
    const settings = createLocalGlobalModeSettings({ fs, env: {}, homeDir });

    await expect(settings.read()).resolves.toBe('unset');
    await settings.write('off', FIXED_NOW);

    await expect(settings.read()).resolves.toBe('off');
    expect(JSON.parse(readFileSync(join(homeDir, '.rdd', 'state.json'), 'utf8'))).toEqual(
      JSON.parse('{"rdd_mode":"off","rdd_mode_recorded_at":"2026-12-06T10:20:30.456Z"}'),
    );
  });

  it('replaces an existing state file and keeps its other fields', async () => {
    const homeDir = sandbox.makeTempDir('rdd-mode-home-');
    const settings = createLocalGlobalModeSettings({ fs, env: {}, homeDir });
    await settings.write('off', FIXED_NOW);
    const statePath = join(homeDir, '.rdd', 'state.json');
    const withExtra = { ...JSON.parse(readFileSync(statePath, 'utf8')), extra: 1 };
    writeFileSync(join(homeDir, '.rdd', 'next.json'), JSON.stringify(withExtra));
    await fs.writeFileAtomic(statePath, readFileSync(join(homeDir, '.rdd', 'next.json')));

    await settings.write('on', FIXED_NOW);

    await expect(settings.read()).resolves.toBe('on');
    expect(JSON.parse(readFileSync(statePath, 'utf8'))).toMatchObject({ extra: 1 });
  });

  it('lets RDD_ENABLED override the state file', async () => {
    const homeDir = sandbox.makeTempDir('rdd-mode-home-');
    await createLocalGlobalModeSettings({ fs, env: {}, homeDir }).write('off', FIXED_NOW);

    await expect(createLocalGlobalModeSettings({ fs, env: { RDD_ENABLED: 'on' }, homeDir }).read()).resolves.toBe('on');
  });
});
