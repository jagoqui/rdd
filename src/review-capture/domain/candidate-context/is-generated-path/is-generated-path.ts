import {
  GENERATED_DIRECTORY_NAMES,
  GENERATED_FILE_SUFFIXES,
  GOLDEN_DIRECTORY_SEGMENT,
  GOLDEN_FILE_SUFFIX,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import { isDependencyLockPath } from '#review-capture/domain/candidate-context/is-dependency-lock-path/is-dependency-lock-path.ts';

const isGoldenPath = (path: string): boolean =>
  path.endsWith(GOLDEN_FILE_SUFFIX) && `/${path}`.includes(GOLDEN_DIRECTORY_SEGMENT);

export const isGeneratedPath = (path: string): boolean =>
  isDependencyLockPath(path) ||
  isGoldenPath(path) ||
  GENERATED_FILE_SUFFIXES.some((suffix) => path.endsWith(suffix)) ||
  path
    .split('/')
    .slice(0, -1)
    .some((segment) => GENERATED_DIRECTORY_NAMES.includes(segment));
