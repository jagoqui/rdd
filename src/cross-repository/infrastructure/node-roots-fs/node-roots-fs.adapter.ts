import { lstat, readdir, realpath } from 'node:fs/promises';

import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';

const kindOf = (stats: { isDirectory: () => boolean; isFile: () => boolean; isSymbolicLink: () => boolean }) => {
  if (stats.isSymbolicLink()) {
    return 'symlink';
  }
  if (stats.isDirectory()) {
    return 'directory';
  }
  return stats.isFile() ? 'file' : 'other';
};

export const createNodeRootsFs = (): AllowedRootsPorts => ({
  realpath: (path) => realpath(path),
  readdir: (path) => readdir(path),
  lstat: async (path) => {
    try {
      return { kind: kindOf(await lstat(path)) };
    } catch {
      return undefined;
    }
  },
});
