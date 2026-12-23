import { basename, join } from 'node:path';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import { SELECTABLE_NAME } from '#cross-repository/domain/allowed-repository/allowed-repository.constants.ts';
import type { ListOutcome, RootRefusal } from '#cross-repository/domain/allowed-repository/allowed-repository.model.ts';

const refuse = (reason: RootRefusal['reason'], detail: string): RootRefusal => ({ kind: 'refused', reason, detail });

const isWorktree = async (ports: AllowedRootsPorts, path: string): Promise<boolean> =>
  (await ports.lstat(join(path, '.git'))) !== undefined;

// The root itself when it is a worktree, then each direct child directory that is one. Links are never followed.
const worktreesUnder = async (ports: AllowedRootsPorts, root: string): Promise<ReadonlyArray<string>> => {
  const found = (await isWorktree(ports, root)) ? [root] : [];
  for (const entry of (await ports.readdir(root)).sort()) {
    const path = join(root, entry);
    if ((await ports.lstat(path))?.kind === 'directory' && (await isWorktree(ports, path))) {
      found.push(path);
    }
  }
  return found;
};

export const listAllowedRepositories = async (
  roots: ReadonlyArray<string>,
  ports: AllowedRootsPorts,
): Promise<ListOutcome> => {
  const byName = new Map<string, string>();
  for (const requested of roots) {
    const root = await ports.realpath(requested).catch(() => undefined);
    if (root === undefined) {
      return refuse('root_unavailable', `allow-root '${requested}' does not exist or cannot be resolved`);
    }
    for (const path of await worktreesUnder(ports, root)) {
      const name = basename(path);
      if (!SELECTABLE_NAME.test(name)) {
        continue;
      }
      const owner = byName.get(name);
      if (owner !== undefined && owner !== path) {
        return refuse('repository_name_collision', `repositories '${owner}' and '${path}' share the name '${name}'`);
      }
      byName.set(name, path);
    }
  }
  const repositories = [...byName].map(([name, root]) => ({ name, root })).sort((a, b) => a.name.localeCompare(b.name));
  return { kind: 'listed', repositories };
};
