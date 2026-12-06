import { join, resolve } from 'node:path';

import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';
import { resolveGitDir } from '#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts';
import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';
import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';
import { assertSupportedObjectFormat } from '#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts';
import { createFsRepositoryLayoutReader } from '#snapshot/infrastructure/repository-layout-reader/fs-repository-layout-reader.adapter.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-config/layered-config/layered-config.ts');
vi.mock('#snapshot/domain/git-config/parse-config/parse-config.ts');
vi.mock('#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts');
vi.mock('#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts');
vi.mock('#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts');

const WORKTREE = resolve('/w');
const DOT_GIT = join(WORKTREE, '.git');
const readerFor = (content: InMemoryFsContent) => createFsRepositoryLayoutReader(createRepositoryFsMock(content));

describe('createFsRepositoryLayoutReader', () => {
  beforeEach(() => {
    vi.mocked(resolveGitDir).mockImplementation(async (_fs, worktree) => (worktree === WORKTREE ? DOT_GIT : undefined));
    vi.mocked(resolveCommonDir).mockImplementation(async (_fs, gitDir) => gitDir);
    vi.mocked(parseConfig).mockImplementation((text) => new Map([['text', text]]));
    vi.mocked(layeredConfig).mockReturnValue(createGitConfig());
  });

  it('delegates git dir and common dir resolution to the shared resolvers', async () => {
    vi.mocked(resolveGitDir).mockResolvedValueOnce('/g');
    vi.mocked(resolveCommonDir).mockResolvedValueOnce('/c');
    const fs = createRepositoryFsMock();
    const reader = createFsRepositoryLayoutReader(fs);

    await expect(reader.resolveGitDir('/w')).resolves.toBe('/g');
    await expect(reader.resolveCommonDir('/g')).resolves.toBe('/c');
    expect(resolveGitDir).toHaveBeenCalledWith(fs, '/w');
    expect(resolveCommonDir).toHaveBeenCalledWith(fs, '/g');
  });

  it('discovers the layout with global, local and worktree config layers in priority order', async () => {
    const worktreeConfig = createGitConfig({ 'extensions.worktreeConfig': 'true' });
    const merged = createGitConfig({ 'core.autocrlf': 'true' });
    vi.mocked(layeredConfig).mockReturnValueOnce(worktreeConfig).mockReturnValueOnce(merged);
    const reader = readerFor({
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
    await readerFor({}).discover(WORKTREE, []);

    expect(vi.mocked(parseConfig).mock.calls).toEqual([['']]);
  });

  it('reads an empty config.worktree when the extension is on but the file is missing', async () => {
    vi.mocked(layeredConfig).mockReturnValueOnce(createGitConfig({ 'extensions.worktreeConfig': 'true' }));

    await readerFor({}).discover(WORKTREE, []);

    expect(vi.mocked(parseConfig).mock.calls).toEqual([[''], ['']]);
  });

  it('rejects a directory that is not the root of a worktree', async () => {
    const elsewhere = resolve('/elsewhere');

    await expect(readerFor({}).discover(elsewhere, [])).rejects.toThrow(
      `${elsewhere} is not the root of a git worktree`,
    );
  });
});
