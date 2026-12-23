import { isAbsolute, join } from 'node:path';

import type { GlobalExcludesEnvironment } from '#compose.model.ts';
import type { RepositoryLayoutReader } from '#snapshot/application/ports/repository-layout-reader.port.ts';

// git's XDG rule: an unset or relative XDG_CONFIG_HOME falls back to ~/.config.
const xdgConfigHome = ({ env, homeDir }: GlobalExcludesEnvironment): string => {
  const xdg = env['XDG_CONFIG_HOME'];
  return xdg !== undefined && isAbsolute(xdg) ? xdg : join(homeDir, '.config');
};

const expandHome = (path: string, homeDir: string): string => {
  if (path === '~') {
    return homeDir;
  }
  return path.startsWith('~/') ? join(homeDir, path.slice(2)) : path;
};

// The excludes file git reads after `info/exclude`: `core.excludesFile` from the repository or the user's own git
// configuration, else `$XDG_CONFIG_HOME/git/ignore`. A relative `core.excludesFile` is meaningless here and is ignored.
export const resolveGlobalExcludeFiles = async (
  layoutReader: RepositoryLayoutReader,
  worktree: string,
  environment: GlobalExcludesEnvironment,
): Promise<ReadonlyArray<string>> => {
  const { homeDir } = environment;
  const home = xdgConfigHome(environment);
  const layout = await layoutReader.discover(worktree, [join(homeDir, '.gitconfig'), join(home, 'git', 'config')]);
  const configured = layout.config.get('core', 'excludesFile');
  const expanded = configured === undefined ? undefined : expandHome(configured, homeDir);
  if (expanded !== undefined && isAbsolute(expanded)) {
    return [expanded];
  }
  return [join(home, 'git', 'ignore')];
};
