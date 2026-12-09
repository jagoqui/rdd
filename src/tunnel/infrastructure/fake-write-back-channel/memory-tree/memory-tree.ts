import type { MemoryTree } from '#tunnel/infrastructure/fake-write-back-channel/memory-tree/memory-tree.model.ts';

const parentsOf = (path: string): Array<string> => {
  const parts = path.split('/');
  return parts.slice(1, -1).map((_part, index) => parts.slice(0, index + 2).join('/'));
};

// Files and directories of the fake connector, keyed by normalized path.
export const createMemoryTree = (): MemoryTree => {
  const files = new Map<string, Uint8Array>();
  const directories = new Set<string>();
  const ensureParents = (path: string): void => {
    for (const parent of parentsOf(path)) {
      directories.add(parent);
    }
  };
  return {
    get: (path) => files.get(path),
    put: (path, bytes) => {
      ensureParents(path);
      files.set(path, bytes.slice());
    },
    stat: (path) => {
      const file = files.get(path);
      if (file !== undefined) {
        return { kind: 'file', size: file.byteLength };
      }
      return directories.has(path) ? { kind: 'directory', size: 0 } : undefined;
    },
    list: (path) => {
      if (!directories.has(path)) {
        return undefined;
      }
      const prefix = `${path}/`;
      return [...files.keys(), ...directories]
        .filter((entry) => entry.startsWith(prefix) && !entry.slice(prefix.length).includes('/'))
        .map((entry) => entry.slice(prefix.length))
        .sort();
    },
    mkdirp: (path) => {
      ensureParents(path);
      directories.add(path);
    },
    rename: (from, to) => {
      const bytes = files.get(from);
      if (bytes === undefined) {
        return false;
      }
      ensureParents(to);
      files.set(to, bytes);
      files.delete(from);
      return true;
    },
    remove: (path) => {
      const prefix = `${path}/`;
      files.delete(path);
      directories.delete(path);
      for (const entry of [...files.keys()].filter((key) => key.startsWith(prefix))) {
        files.delete(entry);
      }
      for (const entry of [...directories].filter((key) => key.startsWith(prefix))) {
        directories.delete(entry);
      }
    },
  };
};
