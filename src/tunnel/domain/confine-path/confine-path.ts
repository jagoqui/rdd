import { TunnelPathEscape } from '#tunnel/domain/tunnel-path-escape/tunnel-path-escape.error.ts';

// Resolves `.` and `..` lexically; a `..` past the first segment is dropped, so it can never climb out of its prefix.
const normalize = (path: string): string => {
  const segments: Array<string> = [];
  for (const segment of path.replaceAll('\\', '/').split('/')) {
    if (segment === '..') {
      segments.pop();
    } else if (segment !== '' && segment !== '.') {
      segments.push(segment);
    }
  }
  const rooted = path.startsWith('/') || path.startsWith('\\');
  return `${rooted ? '/' : ''}${segments.join('/')}`;
};

// Lexical confinement: the normalized path must be the root or live under it. A path with a NUL byte is refused
// outright because the far side may truncate it.
export const confinePath = (root: string, path: string): string => {
  const base = normalize(root);
  const target = normalize(path);
  if (path.includes('\0') || (target !== base && !target.startsWith(`${base}/`))) {
    throw new TunnelPathEscape(path);
  }
  return target;
};
