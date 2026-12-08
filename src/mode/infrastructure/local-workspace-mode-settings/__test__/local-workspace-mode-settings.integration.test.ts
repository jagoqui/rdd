import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createLocalWorkspaceModeSettings } from '#mode/infrastructure/local-workspace-mode-settings/local-workspace-mode-settings.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

const sandbox = createGitSandbox();
const fs = createNodeRepositoryFs();

const worktreeWith = (dir: string, content: string): string => {
  const worktree = sandbox.makeTempDir('rdd-mode-worktree-');
  mkdirSync(join(worktree, dir), { recursive: true });
  writeFileSync(join(worktree, dir, 'settings.json'), content);
  return worktree;
};

afterAll(() => sandbox.cleanup());

describe('local workspace mode settings on a real worktree', () => {
  it('reads capabilities.rdd.enabled from the live settings file of the target worktree', async () => {
    const off = worktreeWith('.platform-agentic', '{"capabilities":{"rdd":{"enabled":false}}}');
    const on = worktreeWith('.platform-agentic', '{"capabilities":{"rdd":{"enabled":true}}}');
    const settings = createLocalWorkspaceModeSettings({ fs });

    await expect(settings.read(off)).resolves.toBe('off');
    await expect(settings.read(on)).resolves.toBe('on');
    await expect(settings.read(sandbox.makeTempDir('rdd-mode-worktree-'))).resolves.toBe('unset');
  });

  it('reads a configured settings folder', async () => {
    const worktree = worktreeWith('config/agentic', '{"capabilities":{"rdd":{"enabled":"yes"}}}');

    await expect(createLocalWorkspaceModeSettings({ fs, settingsDir: 'config/agentic' }).read(worktree)).resolves.toBe(
      'invalid',
    );
  });

  it('refuses to follow a symlinked settings file', async () => {
    const target = worktreeWith('.', '{"capabilities":{"rdd":{"enabled":true}}}');
    const worktree = sandbox.makeTempDir('rdd-mode-worktree-');
    mkdirSync(join(worktree, '.platform-agentic'));
    symlinkSync(join(target, 'settings.json'), join(worktree, '.platform-agentic', 'settings.json'));

    await expect(createLocalWorkspaceModeSettings({ fs }).read(worktree)).resolves.toBe('invalid');
  });
});
