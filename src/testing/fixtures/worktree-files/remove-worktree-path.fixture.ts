import { rmSync } from 'node:fs';
import { join } from 'node:path';

export const removeWorktreePath = (root: string, logicalPath: string): void => {
  rmSync(join(root, logicalPath), { recursive: true, force: true });
};
