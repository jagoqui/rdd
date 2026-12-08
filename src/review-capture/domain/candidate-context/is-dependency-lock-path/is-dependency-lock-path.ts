import { DEPENDENCY_LOCK_FILE_NAMES } from '#review-capture/domain/candidate-context/candidate-context.constants.ts';

export const isDependencyLockPath = (path: string): boolean =>
  DEPENDENCY_LOCK_FILE_NAMES.includes(path.slice(path.lastIndexOf('/') + 1));
