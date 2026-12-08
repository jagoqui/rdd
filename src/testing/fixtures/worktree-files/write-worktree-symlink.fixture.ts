import { mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const writeWorktreeSymlink = (root: string, logicalPath: string, targetText: string): void => {
  const target = join(root, logicalPath);
  mkdirSync(dirname(target), { recursive: true });
  rmSync(target, { force: true });
  symlinkSync(targetText, target);
};
