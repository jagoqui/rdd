import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';
import { UntrackedScopeRefusalError } from '#snapshot/domain/untracked/untracked-scope-refusal-error/untracked-scope-refusal.error.ts';

const FORBIDDEN_SEGMENTS = new Set(['', '.', '..']);

// A logical path is relative, slash-separated and already clean: what `path.Clean` would leave untouched.
const isCanonical = (path: string): boolean =>
  path !== '' &&
  !path.includes('\0') &&
  !path.includes('\\') &&
  // Node decodes a name that is not valid UTF-8 to U+FFFD, so the real file could not be opened by that name.
  !path.includes('\uFFFD') &&
  !path.split('/').some((segment) => FORBIDDEN_SEGMENTS.has(segment));

const refuse = (path: string): UntrackedScopeRefusalError =>
  new UntrackedScopeRefusalError(
    'path_not_canonical',
    path,
    `untracked path ${JSON.stringify(path)} is not a canonical relative path; add it to .gitignore or rename it`,
  );

export const canonicalUntrackedPaths = (paths: ReadonlyArray<string>): Array<string> => {
  const sorted = [...paths].sort(compareBytes);
  for (const [index, path] of sorted.entries()) {
    if (!isCanonical(path)) {
      throw refuse(path);
    }
    if (path === sorted[index - 1]) {
      throw new UntrackedScopeRefusalError(
        'path_not_canonical',
        path,
        `duplicate intended-untracked path ${JSON.stringify(path)}`,
      );
    }
  }
  return sorted;
};
