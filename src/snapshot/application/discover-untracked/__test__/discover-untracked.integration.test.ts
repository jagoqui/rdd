import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { discoverUntracked } from '#snapshot/application/discover-untracked/discover-untracked.use-case.ts';
import { loadIndex } from '#snapshot/application/load-index/load-index.ts';
import { UntrackedScopeRefusalError } from '#snapshot/domain/untracked/untracked-scope-refusal-error/untracked-scope-refusal.error.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const fs = createNodeRepositoryFs();
const ports = createRepositoryPorts({ fs });

afterAll(() => sandbox.cleanup());

const discover = async (worktree: string, globalExcludeFiles: ReadonlyArray<string> = []) => {
  const layout = await ports.layoutReader.discover(worktree, []);
  const index = await loadIndex(fs, layout.gitDir);
  return discoverUntracked({
    fs,
    worktree: layout.worktree,
    commonDir: layout.commonDir,
    trackedPaths: new Set(index.entries.map((entry) => entry.path)),
    globalExcludeFiles,
  });
};

// `git ls-files --others --exclude-standard` is the reference inventory.
const oracle = (worktree: string, extra: ReadonlyArray<string> = []): Array<string> =>
  sandbox
    .git(worktree, ['ls-files', '--others', '--exclude-standard', '-z', ...extra])
    .split('\0')
    .filter((path) => path !== '');

const newRepo = () => sandbox.initRepo(sandbox.makeTempDir());

describe('discoverUntracked against git ls-files --others', () => {
  it('lists untracked files and no tracked, staged or ignored one', async () => {
    const dir = newRepo();
    write(dir, '.gitignore', '*.log\nbuild/\n!keep.log\n/rooted.txt\n');
    write(dir, 'tracked.txt', 't\n');
    write(dir, 'staged.txt', 's\n');
    sandbox.git(dir, ['add', '.gitignore', 'tracked.txt']);
    sandbox.git(dir, ['commit', '-q', '-m', 'base']);
    sandbox.git(dir, ['add', 'staged.txt']);
    for (const path of [
      'new.txt',
      'a.log',
      'keep.log',
      'rooted.txt',
      'sub/rooted.txt',
      'build/out.js',
      'sub/build/x.js',
    ]) {
      write(dir, path, 'x\n');
    }

    const found = await discover(dir);

    expect(found).toEqual(oracle(dir));
    expect(found).toEqual(['keep.log', 'new.txt', 'sub/rooted.txt']);
  });

  it('applies nested .gitignore files, info/exclude and a global excludes file in git precedence order', async () => {
    const dir = newRepo();
    write(dir, 'pkg/.gitignore', '!debug.log\n/local.txt\n');
    write(dir, '.gitignore', '*.log\n');
    write(dir, '.git/info/exclude', 'secret.txt\n');
    const globalExcludes = join(sandbox.makeTempDir(), 'global-ignore');
    writeFileSync(globalExcludes, '.DS_Store\n*.bak\n');
    sandbox.git(dir, ['config', 'core.excludesFile', globalExcludes]);
    for (const path of [
      'pkg/debug.log',
      'pkg/other.log',
      'pkg/local.txt',
      'pkg/deep/local.txt',
      'secret.txt',
      '.DS_Store',
      'a.bak',
      'z.txt',
    ]) {
      write(dir, path, 'x\n');
    }

    expect(await discover(dir, [globalExcludes])).toEqual(oracle(dir));
  });

  it('does not enter an ignored directory even when a rule inside tries to re-include its files', async () => {
    const dir = newRepo();
    write(dir, '.gitignore', 'vendor/\n');
    write(dir, 'vendor/.gitignore', '!keep.txt\n');
    write(dir, 'vendor/keep.txt', 'x\n');
    write(dir, 'src/a.ts', 'x\n');

    const found = await discover(dir);

    expect(found).toEqual(oracle(dir));
    expect(found).toEqual(['.gitignore', 'src/a.ts']);
  });
});

describe('discoverUntracked against git ls-files --others, special entries', () => {
  it('lists a symlink as a file and does not follow a symlinked directory', async () => {
    const dir = newRepo();
    write(dir, 'real/inner.txt', 'x\n');
    symlinkSync('real', join(dir, 'link-dir'));
    symlinkSync('missing-target', join(dir, 'dangling'));

    const found = await discover(dir);

    expect(found).toEqual(oracle(dir));
    expect(found).toEqual(['dangling', 'link-dir', 'real/inner.txt']);
  });

  it('keeps a tracked path out of the inventory even when an ignore rule names it, and skips a gitlink directory', async () => {
    const dir = newRepo();
    write(dir, 'forced.log', 'x\n');
    write(dir, '.gitignore', '*.log\n');
    sandbox.git(dir, ['add', '-f', 'forced.log']);
    sandbox.git(dir, ['update-index', '--add', '--cacheinfo', `160000,${'1'.repeat(40)},mod`]);
    mkdirSync(join(dir, 'mod', '.git'), { recursive: true });
    write(dir, 'mod/file.txt', 'x\n');

    const found = await discover(dir);

    expect(found).toEqual(oracle(dir));
    expect(found).toEqual(['.gitignore']);
  });

  it('orders paths bytewise and handles names with spaces and non-ASCII characters', async () => {
    const dir = newRepo();
    for (const path of ['b file.txt', 'a/ñ.txt', 'a/z.txt', 'A.txt']) {
      write(dir, path, 'x\n');
    }

    expect(await discover(dir)).toEqual(['A.txt', 'a/z.txt', 'a/ñ.txt', 'b file.txt']);
    expect(await discover(dir)).toEqual(oracle(dir).sort());
  });

  it('returns an empty inventory for a clean repository', async () => {
    const dir = newRepo();
    write(dir, 'a.txt', 'x\n');
    sandbox.commitAll(dir);

    expect(await discover(dir)).toEqual([]);
  });

  it('excludes a registered linked worktree and refuses an embedded foreign repository', async () => {
    const dir = newRepo();
    write(dir, 'a.txt', 'x\n');
    sandbox.commitAll(dir);
    sandbox.git(dir, ['worktree', 'add', '-q', '-b', 'side', join(dir, 'wt')]);

    expect(await discover(dir)).toEqual(oracle(dir).filter((path) => !path.startsWith('wt/')));

    const foreign = join(dir, 'foreign');
    mkdirSync(foreign);
    sandbox.git(foreign, ['init', '-q']);
    const refusal = await discover(dir).catch((error: unknown) => error);

    expect(refusal).toBeInstanceOf(UntrackedScopeRefusalError);
    expect(refusal).toMatchObject({ reason: 'embedded_repository', path: 'foreign' });
  });

  it('does not refuse an embedded repository that an ignore rule excludes', async () => {
    const dir = newRepo();
    write(dir, '.gitignore', 'foreign/\n');
    const foreign = join(dir, 'foreign');
    mkdirSync(foreign);
    sandbox.git(foreign, ['init', '-q']);

    expect(await discover(dir)).toEqual(['.gitignore']);
  });
});

describe('discoverUntracked on a repository reached through a symlink', () => {
  it('excludes a registered linked worktree when the repository is reached through a symlinked path', async () => {
    // macOS reaches its temporary directory through the `/var` symlink; git records the real path in `gitdir`.
    const real = newRepo();
    write(real, 'a.txt', 'x\n');
    sandbox.commitAll(real);
    sandbox.git(real, ['worktree', 'add', '-q', '-b', 'side', join(real, 'wt')]);
    const reached = join(sandbox.makeTempDir(), 'via-link');
    symlinkSync(real, reached, 'dir');

    expect(await discover(reached)).toEqual(oracle(real).filter((path) => !path.startsWith('wt/')));
  });
});
