import { join } from 'node:path';

import { resolveGlobalExcludeFiles } from '#compose-global-excludes.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const { layoutReader } = createRepositoryPorts({ fs: createNodeRepositoryFs() });

afterAll(() => sandbox.cleanup());

const resolveWith = (files: Readonly<Record<string, string>>, env: Readonly<Record<string, string>> = {}) => {
  const home = sandbox.makeTempDir('rdd-home-');
  for (const [path, text] of Object.entries(files)) {
    write(home, path, text);
  }
  const worktree = sandbox.initRepo(sandbox.makeTempDir());
  return resolveGlobalExcludeFiles(layoutReader, worktree, { env, homeDir: home }).then((found) => ({ found, home }));
};

describe('resolveGlobalExcludeFiles', () => {
  it('defaults to the XDG ignore file under ~/.config', async () => {
    const { found, home } = await resolveWith({});

    expect(found).toEqual([join(home, '.config', 'git', 'ignore')]);
  });

  it('honors an absolute XDG_CONFIG_HOME and ignores a relative one', async () => {
    expect((await resolveWith({}, { XDG_CONFIG_HOME: '/xdg' })).found).toEqual([join('/xdg', 'git', 'ignore')]);
    const relative = await resolveWith({}, { XDG_CONFIG_HOME: 'rel' });
    expect(relative.found).toEqual([join(relative.home, '.config', 'git', 'ignore')]);
  });

  it('reads core.excludesFile from ~/.gitconfig, expanding ~/ and ~', async () => {
    const home = await resolveWith({ '.gitconfig': '[core]\n\texcludesFile = ~/my-ignore\n' });
    expect(home.found).toEqual([join(home.home, 'my-ignore')]);
    const bare = await resolveWith({ '.gitconfig': '[core]\n\texcludesFile = ~\n' });
    expect(bare.found).toEqual([bare.home]);
  });

  it('reads core.excludesFile from the XDG git config and takes an absolute path as it is', async () => {
    const { found } = await resolveWith({ '.config/git/config': '[core]\n\texcludesFile = /etc/ignore\n' });

    expect(found).toEqual(['/etc/ignore']);
  });

  it('falls back to the XDG ignore file when core.excludesFile is relative', async () => {
    const { found, home } = await resolveWith({ '.gitconfig': '[core]\n\texcludesFile = ignore\n' });

    expect(found).toEqual([join(home, '.config', 'git', 'ignore')]);
  });
});
