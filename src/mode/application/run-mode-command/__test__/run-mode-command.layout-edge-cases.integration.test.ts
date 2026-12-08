import { mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { authorizeModeOperation } from '#mode/application/authorize-mode-operation/authorize-mode-operation.use-case.ts';
import { runModeCommand } from '#mode/application/run-mode-command/run-mode-command.use-case.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';

const sandbox = createGitSandbox();

const setUp = () => {
  const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-mode-layout-'), 'repo'));
  const ports = createLocalModePorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env: {},
    homeDir: sandbox.makeTempDir('rdd-mode-layout-home-'),
    clock: { now: () => FIXED_NOW },
  });
  return {
    worktree,
    disableClone: () => runModeCommand(ports, worktree, { action: 'disable', scope: 'clone' }),
    guard: (path: string) => authorizeModeOperation(ports, path, 'mutate'),
  };
};

const addLinkedWorktree = (worktree: string): { linked: string; gitDir: string } => {
  sandbox.commitAll(worktree, 'initial');
  const linked = join(sandbox.makeTempDir('rdd-mode-layout-linked-'), 'linked');
  sandbox.git(worktree, ['worktree', 'add', '-q', linked]);
  mkdirSync(join(linked, 'src'));
  return { linked, gitDir: sandbox.git(linked, ['rev-parse', '--absolute-git-dir']).trim() };
};

afterAll(() => sandbox.cleanup());

describe('the mode guard on unusual repository layouts (advisories A1 and A2)', () => {
  it('reads the clone level through a symbolic link .git, like git does', async () => {
    const { worktree, disableClone, guard } = setUp();
    await disableClone();
    const linked = join(sandbox.makeTempDir('rdd-mode-layout-symlink-'), 'linked');
    mkdirSync(join(linked, 'src'), { recursive: true });
    symlinkSync(join(worktree, '.git'), join(linked, '.git'));

    await expect(guard(join(linked, 'src'))).resolves.toMatchObject({ allowed: false, source: 'clone' });
  });

  it.each([
    ['its gitdir was removed', (gitDir: string) => rmSync(gitDir, { recursive: true })],
    ['its commondir file is missing', (gitDir: string) => rmSync(join(gitDir, 'commondir'))],
    ['its commondir points nowhere', (gitDir: string) => writeFileSync(join(gitDir, 'commondir'), '../nowhere\n')],
  ])('counts a linked worktree whose metadata is dangling as OFF when %s', async (_label, corrupt) => {
    const { worktree, guard } = setUp();
    const { linked, gitDir } = addLinkedWorktree(worktree);
    corrupt(gitDir);

    await expect(guard(join(linked, 'src'))).resolves.toMatchObject({ allowed: false, reason: 'rdd_disabled' });
  });

  it('counts a .git file that points at a missing gitdir as OFF', async () => {
    const { guard } = setUp();
    const broken = join(sandbox.makeTempDir('rdd-mode-layout-nowhere-'), 'broken');
    mkdirSync(join(broken, 'src'), { recursive: true });
    writeFileSync(join(broken, '.git'), `gitdir: ${join(broken, 'missing-gitdir')}\n`);

    await expect(guard(join(broken, 'src'))).resolves.toMatchObject({ allowed: false, reason: 'rdd_disabled' });
  });
});
