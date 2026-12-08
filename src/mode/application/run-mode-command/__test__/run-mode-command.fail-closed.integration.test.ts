import { mkdirSync, writeFileSync } from 'node:fs';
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
const WORKSPACE_OFF = '{"capabilities":{"rdd":{"enabled":false}}}';

const setUp = () => {
  const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-mode-guard-'), 'repo'));
  const ports = createLocalModePorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env: {},
    homeDir: sandbox.makeTempDir('rdd-mode-guard-home-'),
    clock: { now: () => FIXED_NOW },
  });
  const run = async (command: ModeCommand, path = worktree): Promise<ModeCommandResult> => {
    const result = await runModeCommand(ports, path, command);
    expect(validateStatus(result.status), JSON.stringify(validateStatus.errors)).toBe(true);
    return result;
  };
  const guard = async (path: string) => {
    const gate = await authorizeModeOperation(ports, path, 'mutate');
    expect(validateStatus(gate.status), JSON.stringify(validateStatus.errors)).toBe(true);
    return gate;
  };
  return { worktree, run, guard };
};

const writeWorkspaceOff = (worktree: string): void => {
  mkdirSync(join(worktree, '.platform-agentic'), { recursive: true });
  writeFileSync(join(worktree, '.platform-agentic', 'settings.json'), WORKSPACE_OFF);
};

afterAll(() => sandbox.cleanup());

describe('the mode guard fails closed from any path inside a worktree', () => {
  it('refuses mutation from a subdirectory of a clone whose override is OFF', async () => {
    const { worktree, run, guard } = setUp();
    await run({ action: 'disable', scope: 'clone' });
    mkdirSync(join(worktree, 'src', 'deep'), { recursive: true });

    await expect(guard(join(worktree, 'src'))).resolves.toMatchObject({ allowed: false, reason: 'rdd_disabled' });
    await expect(guard(join(worktree, 'src', 'deep'))).resolves.toMatchObject({
      allowed: false,
      source: 'clone',
    });
  });

  it('refuses mutation from a subdirectory of a worktree whose workspace settings are OFF', async () => {
    const { worktree, guard } = setUp();
    writeWorkspaceOff(worktree);
    mkdirSync(join(worktree, 'src'));

    await expect(guard(join(worktree, 'src'))).resolves.toMatchObject({
      allowed: false,
      reason: 'rdd_disabled',
      source: 'workspace',
    });
  });

  it('writes the clone override from a subdirectory into the clone of the enclosing worktree', async () => {
    const { worktree, run } = setUp();
    mkdirSync(join(worktree, 'src'));

    await run({ action: 'disable', scope: 'clone' }, join(worktree, 'src'));

    await expect(run({ action: 'status' })).resolves.toMatchObject({ status: { clone: 'off', source: 'clone' } });
  });

  it('shares the clone override with a linked worktree but reads each worktree workspace settings', async () => {
    const { worktree, run, guard } = setUp();
    sandbox.commitAll(worktree, 'initial');
    const linked = join(sandbox.makeTempDir('rdd-mode-guard-linked-'), 'linked');
    sandbox.git(worktree, ['worktree', 'add', '-q', linked]);
    mkdirSync(join(linked, 'src'));
    mkdirSync(join(worktree, 'src'));
    writeWorkspaceOff(linked);

    await expect(guard(join(linked, 'src'))).resolves.toMatchObject({ allowed: false, source: 'workspace' });
    await expect(guard(join(worktree, 'src'))).resolves.toMatchObject({ allowed: true });
    await run({ action: 'disable', scope: 'clone' });
    await expect(guard(join(worktree, 'src'))).resolves.toMatchObject({ allowed: false, source: 'clone' });
    await expect(guard(join(linked, 'src'))).resolves.toMatchObject({ allowed: false, source: 'clone' });
  });

  it('counts an enclosing .git file that is not a gitdir file as OFF instead of skipping it', async () => {
    const { worktree, guard } = setUp();
    const broken = join(sandbox.makeTempDir('rdd-mode-guard-broken-'), 'broken');
    mkdirSync(join(broken, 'src'), { recursive: true });
    writeFileSync(join(broken, '.git'), 'not a gitdir file');

    expect(worktree).not.toBe(broken);
    await expect(guard(join(broken, 'src'))).resolves.toMatchObject({ allowed: false, reason: 'rdd_disabled' });
  });

  it('reports a path outside any repository as having no clone level and keeps it schema-valid', async () => {
    const { run, guard } = setUp();
    const outside = sandbox.makeTempDir('rdd-mode-guard-outside-');

    await expect(run({ action: 'status' }, outside)).resolves.toMatchObject({ status: { source: 'default' } });
    await expect(guard(outside)).resolves.toMatchObject({ allowed: true });
    await expect(run({ action: 'disable', scope: 'clone' }, outside)).resolves.toMatchObject({
      outcome: 'refused',
      reason: 'clone_mode_unavailable',
    });
  });
});
