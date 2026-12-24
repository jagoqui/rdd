import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { discoverUntracked } from '#snapshot/application/discover-untracked/discover-untracked.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();
const fs = createNodeRepositoryFs();
const ports = createRepositoryPorts({ fs });

afterAll(() => sandbox.cleanup());

const TREE = [
  'a.c',
  'a.h',
  'a.o',
  'foo',
  'x/foo',
  'x/y/foo',
  'foo/bar',
  'a/b',
  'a/x/b',
  'a/x/y/b',
  'doc/a.txt',
  'doc/sub/b.txt',
  'doc/sub/c.md',
  'f1',
  'f12',
  'ab',
  'Ab',
  '9',
  '-',
  '#hash',
  '!bang',
  'sp ace',
];

const PATTERNS = [
  '**/foo',
  'foo/**',
  'a/**/b',
  '*.[ch]',
  '*.[!c]',
  '?1',
  'f?',
  'doc/*.txt',
  'doc/**/*.md',
  '/foo',
  'foo/',
  '\\#hash',
  '\\!bang',
  '[[:digit:]]',
  '[[:alpha:]]b',
  '[a-b]b',
  '[]-]',
  'sp\\ ace',
  '*',
  '!*.c\n*',
];

const inventoryOf = async (worktree: string): Promise<Array<string>> => {
  const layout = await ports.layoutReader.discover(worktree, []);
  return discoverUntracked({ fs, worktree: layout.worktree, commonDir: layout.commonDir, trackedPaths: new Set() });
};

const oracleOf = (worktree: string): Array<string> =>
  sandbox
    .git(worktree, ['ls-files', '--others', '--exclude-standard', '-z'])
    .split('\0')
    .filter((path) => path !== '');

describe('discoverUntracked ignore patterns against git', () => {
  it.each(PATTERNS)('agrees with git for the pattern %j', async (pattern) => {
    const dir = sandbox.initRepo(sandbox.makeTempDir());
    for (const path of TREE) {
      write(dir, path.replace(/^foo$/u, 'foo.dir/placeholder').replace(/^foo\/bar$/u, 'foo/bar'), 'x\n');
    }
    write(dir, '.gitignore', `${pattern}\n`);

    expect(await inventoryOf(dir)).toEqual(oracleOf(dir));
  });
});
