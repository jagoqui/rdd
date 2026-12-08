const FORBIDDEN_SEGMENTS = new Set(['', '.', '..']);

export const isCanonicalLogicalPath = (path: string): boolean =>
  path !== '' &&
  !path.includes('\0') &&
  !path.includes('\\') &&
  !path.startsWith('/') &&
  path.split('/').every((segment) => !FORBIDDEN_SEGMENTS.has(segment));
