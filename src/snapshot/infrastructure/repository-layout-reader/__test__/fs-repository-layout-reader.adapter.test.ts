import { join, resolve } from 'node:path';

import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';
import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';
import { assertSupportedObjectFormat } from '#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts';
import { parseGitdirFile } from '#snapshot/domain/repository-layout/parse-gitdir-file/parse-gitdir-file.ts';
import { createFsRepositoryLayoutReader } from '#snapshot/infrastructure/repository-layout-reader/fs-repository-layout-reader.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-config/layered-config/layered-config.ts');
vi.mock('#snapshot/domain/git-config/parse-config/parse-config.ts');
vi.mock('#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts');
vi.mock('#snapshot/domain/repository-layout/parse-gitdir-file/parse-gitdir-file.ts');

const WORKTREE = resolve('/w');
const DOT_GIT = join(WORKTREE, '.git');
const directory = createFileStat({ kind: 'directory' });
const file = createFileStat({ kind: 'file' });
const readerFor = (content: InMemoryFsContent) => createFsRepositoryLayoutReader(createRepositoryFsMock(content));

describe('createFsRepositoryLayoutReader', () => {
  beforeEach(() => {
    vi.mocked(parseConfig).mockImplementation((text) => new Map([['text', text]]));
    vi.mocked(layeredConfig).mockReturnValue(createGitConfig());
  });

  it('resolves a .git directory, a gitdir file relative to the worktree or absolute, and nothing else', async () => {
    vi.mocked(parseGitdirFile).mockReturnValueOnce('../wt-git').mockReturnValueOnce('/abs/git');
    const gitFile = readerFor({ stats: { [DOT_GIT]: file }, files: { [DOT_GIT]: 'gitdir: x' } });

    await expect(readerFor({ stats: { [DOT_GIT]: directory } }).resolveGitDir(WORKTREE)).resolves.toBe(DOT_GIT);
    await expect(gitFile.resolveGitDir(WORKTREE)).resolves.toBe(resolve(WORKTREE, '../wt-git'));
    await expect(gitFile.resolveGitDir(WORKTREE)).resolves.toBe('/abs/git');
    await expect(readerFor({}).resolveGitDir(WORKTREE)).resolves.toBeUndefined();
    await expect(
      readerFor({ stats: { [DOT_GIT]: createFileStat({ kind: 'symlink' }) } }).resolveGitDir(WORKTREE),
    ).resolves.toBeUndefined();
  });

  it('rejects a .git file that is not a gitdir file', async () => {
    vi.mocked(parseGitdirFile).mockReturnValue(undefined);

    await expect(readerFor({ stats: { [DOT_GIT]: file } }).resolveGitDir(WORKTREE)).rejects.toThrow(
      expect.objectContaining({ code: 'repository_layout_invalid' }),
    );
    expect(parseGitdirFile).toHaveBeenCalledWith('');
  });

  it('follows commondir, relative or absolute, and defaults to the git dir', async () => {
    const gitDir = '/repo/.git/worktrees/wt';
    const relativeCommon = readerFor({ files: { [join(gitDir, 'commondir')]: '../..\n' } });
    const absoluteCommon = readerFor({ files: { [join(gitDir, 'commondir')]: '/elsewhere' } });

    await expect(relativeCommon.resolveCommonDir(gitDir)).resolves.toBe('/repo/.git');
    await expect(absoluteCommon.resolveCommonDir(gitDir)).resolves.toBe('/elsewhere');
    await expect(readerFor({}).resolveCommonDir(gitDir)).resolves.toBe(gitDir);
  });

  it('discovers the layout with global, local and worktree config layers in priority order', async () => {
    const worktreeConfig = createGitConfig({ 'extensions.worktreeConfig': 'true' });
    const merged = createGitConfig({ 'core.autocrlf': 'true' });
    vi.mocked(layeredConfig).mockReturnValueOnce(worktreeConfig).mockReturnValueOnce(merged);
    const reader = readerFor({
      stats: { [DOT_GIT]: directory },
      files: {
        '/global': 'global',
        [join(DOT_GIT, 'config')]: 'local',
        [join(DOT_GIT, 'config.worktree')]: 'worktree',
      },
    });

    const layout = await reader.discover('/w/', ['/global', '/missing']);

    expect(layout).toEqual({ worktree: WORKTREE, gitDir: DOT_GIT, commonDir: DOT_GIT, config: merged });
    expect(vi.mocked(parseConfig).mock.calls.map(([text]) => text)).toEqual(['global', 'local', 'worktree']);
    expect(assertSupportedObjectFormat).toHaveBeenCalledWith(merged);
  });

  it('reads an empty local config and skips config.worktree when the extension is off', async () => {
    await readerFor({ stats: { [DOT_GIT]: directory } }).discover(WORKTREE, []);

    expect(vi.mocked(parseConfig).mock.calls).toEqual([['']]);
  });

  it('reads an empty config.worktree when the extension is on but the file is missing', async () => {
    vi.mocked(layeredConfig).mockReturnValueOnce(createGitConfig({ 'extensions.worktreeConfig': 'true' }));

    await readerFor({ stats: { [DOT_GIT]: directory } }).discover(WORKTREE, []);

    expect(vi.mocked(parseConfig).mock.calls).toEqual([[''], ['']]);
  });

  it('rejects a directory that is not the root of a worktree', async () => {
    await expect(readerFor({}).discover(WORKTREE, [])).rejects.toThrow(`${WORKTREE} is not the root of a git worktree`);
  });
});
