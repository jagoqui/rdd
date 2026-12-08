import { join, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';
import { readTextFile } from '#shared/infrastructure/git-directory/read-text-file/read-text-file.ts';
import { resolveCommonDir } from '#shared/infrastructure/git-directory/resolve-common-dir/resolve-common-dir.ts';
import { resolveGitDir } from '#shared/infrastructure/git-directory/resolve-git-dir/resolve-git-dir.ts';
import type { RepositoryLayoutReader } from '#snapshot/application/ports/repository-layout-reader.port.ts';
import type { ConfigValues } from '#snapshot/domain/git-config/git-config.model.ts';
import { layeredConfig } from '#snapshot/domain/git-config/layered-config/layered-config.ts';
import { parseConfig } from '#snapshot/domain/git-config/parse-config/parse-config.ts';
import { assertSupportedObjectFormat } from '#snapshot/domain/repository-layout/assert-supported-object-format/assert-supported-object-format.ts';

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
    const text = await readTextFile(fs, path);
    if (text !== undefined) {
      layers.push(parseConfig(text));
    }
  }
  const local = parseConfig((await readTextFile(fs, join(commonDir, 'config'))) ?? '');
  layers.push(local);
  if (layeredConfig([local]).getBool('extensions', 'worktreeConfig', false)) {
    layers.push(parseConfig((await readTextFile(fs, join(gitDir, 'config.worktree'))) ?? ''));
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
