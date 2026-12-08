import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export const writeWorktreeFile = (
  root: string,
  logicalPath: string,
  content: string | Uint8Array,
  mode?: number,
): void => {
  const target = join(root, logicalPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  if (mode !== undefined) {
    chmodSync(target, mode);
  }
};
