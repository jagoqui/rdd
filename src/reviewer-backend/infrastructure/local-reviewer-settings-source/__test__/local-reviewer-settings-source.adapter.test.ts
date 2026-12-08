import { join } from 'node:path';

import { parseReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-settings/parse-reviewer-settings.ts';
import { parseWorkspaceReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-workspace-reviewer-models/parse-workspace-reviewer-models.ts';
import { createLocalReviewerSettingsSource } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.adapter.ts';
import type { JsonFileReading } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.model.ts';
import { readEnvironmentSettings } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-environment-settings/read-environment-settings.ts';
import { readJsonFile } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-json-file/read-json-file.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#reviewer-backend/domain/reviewer-settings/parse-reviewer-settings/parse-reviewer-settings.ts');
vi.mock(
  '#reviewer-backend/domain/reviewer-settings/parse-workspace-reviewer-models/parse-workspace-reviewer-models.ts',
);
vi.mock(
  '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-environment-settings/read-environment-settings.ts',
);
vi.mock('#reviewer-backend/infrastructure/local-reviewer-settings-source/read-json-file/read-json-file.ts');

const GLOBAL_PATH = join('/home', '.rdd', 'reviewer.json');
const WORKSPACE_PATH = join('/w', '.platform-agentic', 'settings.json');
const globalSettings = { baseUrl: 'https://api.example.com/v1', models: { roles: {} } };
const environment = { models: { roles: {} } };
const workspaceModels = { default: { model: 'ws' }, roles: {} };
const options = () => ({
  fs: createRepositoryFsMock(),
  env: { RDD_REVIEWER_MODEL: 'm' },
  homeDir: '/home',
  workspaceSettingsPath: WORKSPACE_PATH,
});

const files = (global: JsonFileReading, workspace: JsonFileReading) => {
  vi.mocked(readJsonFile).mockImplementation(async (_fs, path) => (path === GLOBAL_PATH ? global : workspace));
};

describe('createLocalReviewerSettingsSource', () => {
  beforeEach(() => {
    vi.mocked(readEnvironmentSettings).mockReturnValue(environment);
    vi.mocked(parseReviewerSettings).mockReturnValue({ kind: 'valid', settings: globalSettings });
    vi.mocked(parseWorkspaceReviewerModels).mockReturnValue(workspaceModels);
  });

  it('reads the environment, the global file and the workspace models into three layers', async () => {
    files({ kind: 'valid', value: { g: 1 } }, { kind: 'valid', value: { reviewer: { models: { w: 1 } } } });
    const source = createLocalReviewerSettingsSource(options());

    await expect(source.read()).resolves.toEqual({
      kind: 'valid',
      layers: { global: globalSettings, workspaceModels, environment },
    });
    expect(readEnvironmentSettings).toHaveBeenCalledWith({ RDD_REVIEWER_MODEL: 'm' });
    expect(parseReviewerSettings).toHaveBeenCalledWith({ g: 1 });
    expect(parseWorkspaceReviewerModels).toHaveBeenCalledWith({ w: 1 });
  });

  it('treats absent files as empty layers', async () => {
    files({ kind: 'absent' }, { kind: 'absent' });

    await expect(createLocalReviewerSettingsSource(options()).read()).resolves.toEqual({
      kind: 'valid',
      layers: { global: { models: { roles: {} } }, workspaceModels: { roles: {} }, environment },
    });
    expect(parseReviewerSettings).not.toHaveBeenCalled();
  });

  it('is invalid when the global file is not valid JSON, without parsing it', async () => {
    files({ kind: 'invalid' }, { kind: 'absent' });

    await expect(createLocalReviewerSettingsSource(options()).read()).resolves.toEqual({ kind: 'invalid' });
    expect(parseReviewerSettings).not.toHaveBeenCalled();
  });

  it('is invalid when the global file does not satisfy the settings contract', async () => {
    files({ kind: 'valid', value: 'x' }, { kind: 'absent' });
    vi.mocked(parseReviewerSettings).mockReturnValue({ kind: 'invalid' });

    await expect(createLocalReviewerSettingsSource(options()).read()).resolves.toEqual({ kind: 'invalid' });
  });

  it.each<[string, JsonFileReading]>([
    ['an invalid workspace file', { kind: 'invalid' }],
    ['a workspace file with no reviewer section', { kind: 'valid', value: { other: true } }],
    ['a workspace file that is not an object', { kind: 'valid', value: [1] }],
    ['a reviewer section that is not an object', { kind: 'valid', value: { reviewer: 'x' } }],
  ])('ignores %s without making the settings invalid', async (_label, workspace) => {
    files({ kind: 'absent' }, workspace);

    await expect(createLocalReviewerSettingsSource(options()).read()).resolves.toMatchObject({
      kind: 'valid',
      layers: { workspaceModels: { roles: {} } },
    });
    expect(parseWorkspaceReviewerModels).not.toHaveBeenCalled();
  });

  it('reads the global file from the home directory of the user and never from the workspace', async () => {
    files({ kind: 'absent' }, { kind: 'absent' });

    await createLocalReviewerSettingsSource(options()).read();

    expect(vi.mocked(readJsonFile).mock.calls.map(([, path]) => path)).toEqual([GLOBAL_PATH, WORKSPACE_PATH]);
  });
});
