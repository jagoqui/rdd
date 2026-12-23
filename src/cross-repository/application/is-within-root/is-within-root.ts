import { isAbsolute, relative, sep } from 'node:path';

// Path containment by relation, never by string prefix: '/workshop' is not inside '/work'. Both paths are canonical.
export const isWithinRoot = (root: string, candidate: string): boolean => {
  const path = relative(root, candidate);
  return path === '' || (path !== '..' && !path.startsWith(`..${sep}`) && !isAbsolute(path));
};
