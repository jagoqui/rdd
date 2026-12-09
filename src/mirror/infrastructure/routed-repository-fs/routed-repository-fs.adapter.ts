import { posix } from 'node:path';
import type { RoutedRepositoryFsOptions } from '#mirror/infrastructure/routed-repository-fs/routed-repository-fs.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

// Compared without case: Windows paths ignore it, and sending a differently cased spelling of the state subtree to
// the channel (where it does not exist) is the safe side; the mirror never holds RDD state.
const normalize = (path: string): string =>
  posix.normalize(path.replaceAll('\\', '/')).replace(/\/+$/u, '').toLowerCase();

const readOnly = (operation: string, path: string): Error =>
  Object.assign(new Error(`EROFS: ${operation} ${path}: the gateway mirror is read-only`), { code: 'EROFS' });

// Routes by path: the state subtree goes to the write-back channel and everything else to the mirror, which can
// only be read. RDD state is therefore never read from the mirror, even if a stale copy of it exists there.
export const createRoutedRepositoryFs = ({ mirror, state, stateRoot }: RoutedRepositoryFsOptions): RepositoryFs => {
  const root = normalize(stateRoot);
  const isState = (path: string): boolean => {
    const target = normalize(path);
    return target === root || target.startsWith(`${root}/`);
  };
  const route = (path: string): RepositoryFs => (isState(path) ? state : mirror);
  return {
    readFile: async (path) => route(path).readFile(path),
    readFileIfExists: async (path) => route(path).readFileIfExists(path),
    lstat: async (path) => route(path).lstat(path),
    readlink: async (path) => route(path).readlink(path),
    readdir: async (path) => route(path).readdir(path),
    mkdir: async (path) => {
      if (!isState(path)) {
        throw readOnly('mkdir', path);
      }
      return state.mkdir(path);
    },
    writeFileAtomic: async (path, data) => {
      if (!isState(path)) {
        throw readOnly('write', path);
      }
      return state.writeFileAtomic(path, data);
    },
    removeTree: async (path) => {
      if (!isState(path)) {
        throw readOnly('remove', path);
      }
      return state.removeTree(path);
    },
  };
};
