import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';

import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import type { ModeCommand, ModeCommandResult } from '#mode/application/mode-command/mode-command.model.ts';
import { runModeCommand } from '#mode/application/run-mode-command/run-mode-command.use-case.ts';
import schema from '#mode/domain/mode-status/rdd-mode-status.schema.json' with { type: 'json' };
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';

const sandbox = createGitSandbox();
const validateStatus = new Ajv2020({ strict: true }).compile(schema);
const SETTINGS = '{"capabilities":{"rdd":{"enabled":false}},"other":true}';

const setUp = (env: Readonly<Record<string, string>> = {}) => {
  const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-mode-e2e-'), 'repo'));
  const ports = createLocalModePorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env,
    homeDir: sandbox.makeTempDir('rdd-mode-e2e-home-'),
    clock: { now: () => FIXED_NOW },
  });
  const run = async (command: ModeCommand): Promise<ModeCommandResult> => {
    const result = await runModeCommand(ports, worktree, command);
    expect(validateStatus(result.status), JSON.stringify(validateStatus.errors)).toBe(true);
    return result;
  };
  return { worktree, ports, run };
};

afterAll(() => sandbox.cleanup());

describe('mode status|enable|disable on a local repository', () => {
  it('is on by default and lets the global level turn RDD off and on again', async () => {
    const { run } = setUp();

    await expect(run({ action: 'status' })).resolves.toMatchObject({
      outcome: 'reported',
      status: { source: 'default' },
    });
    await expect(run({ action: 'disable', scope: 'global' })).resolves.toMatchObject({
      outcome: 'applied',
      status: { global: 'off', effective: 'off', source: 'global' },
    });
    await expect(run({ action: 'enable', scope: 'global' })).resolves.toMatchObject({
      status: { global: 'on', effective: 'on', source: 'global' },
    });
  });

  it('disables only this clone with a compare-and-set revision and re-enables it', async () => {
    const { run } = setUp();

    const disabled = await run({ action: 'disable', scope: 'clone' });
    expect(disabled).toMatchObject({ outcome: 'applied', status: { clone: 'off', source: 'clone' } });
    await expect(run({ action: 'disable', scope: 'clone' })).resolves.toMatchObject({ outcome: 'unchanged' });
    await expect(run({ action: 'enable', scope: 'clone', expectedRevision: 'sha256:stale' })).resolves.toMatchObject({
      outcome: 'refused',
      reason: 'clone_mode_revision_mismatch',
    });
    const enabled = await run({ action: 'enable', scope: 'clone', expectedRevision: disabled.status.revision ?? '' });
    expect(enabled).toMatchObject({ outcome: 'applied', status: { clone: '', effective: 'on', source: 'default' } });
  });

  it('lets a global OFF win without reading the other levels and refuses clearing the clone under it', async () => {
    const { run } = setUp({ RDD_ENABLED: 'off' });

    await run({ action: 'disable', scope: 'clone' });

    await expect(run({ action: 'status' })).resolves.toMatchObject({
      status: { global: 'off', workspace: '', clone: '', source: 'global' },
    });
    await expect(run({ action: 'enable', scope: 'clone' })).resolves.toMatchObject({
      outcome: 'refused',
      reason: 'rdd_disabled',
    });
  });

  it('refuses global writes while RDD_ENABLED decides the global level', async () => {
    const { run } = setUp({ RDD_ENABLED: 'off' });

    for (const action of ['enable', 'disable'] as const) {
      await expect(run({ action, scope: 'global' })).resolves.toMatchObject({
        outcome: 'refused',
        reason: 'global_mode_set_by_environment',
        status: { global: 'off', source: 'global' },
      });
    }
  });

  it('reads the versioned workspace setting live and never writes it', async () => {
    const { worktree, ports, run } = setUp();
    mkdirSync(join(worktree, '.platform-agentic'));
    writeFileSync(join(worktree, '.platform-agentic', 'settings.json'), SETTINGS);

    await run({ action: 'enable', scope: 'global' });
    await run({ action: 'disable', scope: 'clone' });

    await expect(run({ action: 'status' })).resolves.toMatchObject({
      status: { global: 'on', workspace: 'off', clone: 'off', source: 'clone' },
    });
    await expect(authorizeModeOperation(ports, worktree, 'mutate')).resolves.toMatchObject({
      allowed: false,
      source: 'clone',
      continuation: { command: ['mode', 'enable', '--scope', 'clone'] },
    });
    expect(readFileSync(join(worktree, '.platform-agentic', 'settings.json'), 'utf8')).toBe(SETTINGS);
  });
});

describe('mode gate and boundaries on a local repository', () => {
  it('refuses mutating verbs with rdd_disabled while reads stay available', async () => {
    const { worktree, ports, run } = setUp();
    await run({ action: 'disable', scope: 'clone' });

    await expect(authorizeModeOperation(ports, worktree, 'read')).resolves.toMatchObject({ allowed: true });
    await expect(authorizeModeOperation(ports, worktree, 'mutate')).resolves.toMatchObject({
      allowed: false,
      reason: 'rdd_disabled',
      continuation: { command: ['mode', 'enable', '--scope', 'clone'] },
    });
  });

  it('records no consent when enabling, only override generations', async () => {
    const { worktree, run } = setUp();

    await run({ action: 'disable', scope: 'clone' });
    await run({ action: 'enable', scope: 'clone' });

    const modeDirectory = join(sandbox.gitCommonDir(worktree), 'rdd', 'review-mode', 'rar-authority', 'v1', 'rdd-mode');
    expect(readdirSync(modeDirectory).toSorted()).toEqual(['gen-0000000001.json', 'gen-0000000002.json']);
  });

  it('refuses the clone scope outside a git repository', async () => {
    const ports = createLocalModePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-mode-e2e-home-'),
      clock: { now: () => FIXED_NOW },
    });

    await expect(
      runModeCommand(ports, sandbox.makeTempDir('rdd-mode-plain-'), { action: 'disable', scope: 'clone' }),
    ).resolves.toMatchObject({ outcome: 'refused', reason: 'clone_mode_unavailable', status: { source: 'default' } });
  });
});
