import { createHash } from 'node:crypto';
import { lstatSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const fingerprintFile = (path: string): { isDirectory: boolean; value: string } => {
  const stat = lstatSync(path, { bigint: true });
  const digest = stat.isFile() ? createHash('sha256').update(readFileSync(path)).digest('hex') : 'link';
  return { isDirectory: stat.isDirectory(), value: `${stat.size}:${stat.mtimeNs}:${digest}` };
};

export const fingerprintGitDirs = (dirs: ReadonlyArray<string>, namespace = 'rdd'): Map<string, string> => {
  const result = new Map<string, string>();
  const walk = (root: string, dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const rel = relative(root, full);
      if (rel === namespace || rel.startsWith(`${namespace}/`)) {
        continue;
      }
      const fingerprint = fingerprintFile(full);
      if (fingerprint.isDirectory) {
        walk(root, full);
      } else {
        result.set(`${root}:${rel}`, fingerprint.value);
      }
    }
  };
  for (const root of new Set(dirs)) {
    walk(root, root);
  }
  return result;
};
