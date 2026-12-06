import { isAbsolute, join, resolve } from 'node:path';

import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import type { RepositoryLayoutReader } from '#snapshot/application/ports/repository-layout-reader.port.ts';
import type { ConfigValues } from '#snapshot/domain/git-config/git-config.model.ts';
import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';
import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';
import { RepositoryLayoutError } from '#snapshot/domain/refusal/repository-layout-error/repository-layout.error.ts';
import { assertSupportedObjectFormat } from '#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts';
import { parseGitdirFile } from '#snapshot/domain/repository-layout/parse-gitdir-file/parse-gitdir-file.ts';

const decoder = new TextDecoder();

const readText = async (fs: RepositoryFs, path: string): Promise<string | undefined> => {
  const bytes = await fs.readFileIfExists(path);
  return bytes === undefined ? undefined : decoder.decode(bytes);
};

const resolveFrom = (base: string, target: string): string => (isAbsolute(target) ? target : resolve(base, target));

// `<worktree>/.git` is a directory, or a `gitdir:` file for linked worktrees and submodules.
const resolveGitDir = async (fs: RepositoryFs, worktree: string): Promise<string | undefined> => {
  const dotGit = join(worktree, '.git');
  const stat = await fs.lstat(dotGit);
  if (stat?.kind === 'directory') {
    return dotGit;
  }
  if (stat?.kind !== 'file') {
    return undefined;
  }
  const target = parseGitdirFile((await readText(fs, dotGit)) ?? '');
  if (target === undefined) {
    throw new RepositoryLayoutError(`${dotGit} is not a valid gitdir file`);
  }
  return resolveFrom(worktree, target);
};

const resolveCommonDir = async (fs: RepositoryFs, gitDir: string): Promise<string> => {
  const text = await readText(fs, join(gitDir, 'commondir'));
  return text === undefined ? gitDir : resolveFrom(gitDir, text.trim());
};

// Layers from lowest to highest priority: global paths, `<common-dir>/config`, then `config.worktree`
// when `extensions.worktreeConfig` is set in the local config.
const readConfigLayers = async (
  fs: RepositoryFs,
  globalConfigPaths: ReadonlyArray<string>,
  gitDir: string,
  commonDir: string,
): Promise<Array<ConfigValues>> => {
  const layers: Array<ConfigValues> = [];
  for (const path of globalConfigPaths) {
    const text = await readText(fs, path);
    if (text !== undefined) {
      layers.push(parseConfig(text));
    }
  }
  const local = parseConfig((await readText(fs, join(commonDir, 'config'))) ?? '');
  layers.push(local);
  if (layeredConfig([local]).getBool('extensions', 'worktreeConfig', false)) {
    layers.push(parseConfig((await readText(fs, join(gitDir, 'config.worktree'))) ?? ''));
  }
  return layers;
};

export const createFsRepositoryLayoutReader = (fs: RepositoryFs): RepositoryLayoutReader => ({
  resolveGitDir: (worktree) => resolveGitDir(fs, worktree),
  resolveCommonDir: (gitDir) => resolveCommonDir(fs, gitDir),
  discover: async (worktree, globalConfigPaths) => {
    const root = resolve(worktree);
    const gitDir = await resolveGitDir(fs, root);
    if (gitDir === undefined) {
      throw new RepositoryLayoutError(`${root} is not the root of a git worktree`);
    }
    const commonDir = await resolveCommonDir(fs, gitDir);
    const config = layeredConfig(await readConfigLayers(fs, globalConfigPaths, gitDir, commonDir));
    assertSupportedObjectFormat(config);
    return { worktree: root, gitDir, commonDir, config };
  },
});
