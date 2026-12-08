import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { pathBaseName } from '#assessment/domain/risk-evidence/path-base-name/path-base-name.ts';
import {
  TEST_DIRECTORY_SEGMENTS,
  TEST_NAME_INFIXES,
  TEST_NAME_SUFFIXES,
  TEST_PYTHON_EXTENSION,
  TEST_PYTHON_PREFIX,
} from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

const isInTestDirectory = (path: string): boolean =>
  asciiLower(path)
    .split('/')
    .slice(0, -1)
    .some((segment) => TEST_DIRECTORY_SEGMENTS.has(segment));

const hasTestName = (name: string): boolean =>
  TEST_NAME_SUFFIXES.some((suffix) => name.endsWith(suffix)) ||
  TEST_NAME_INFIXES.some((infix) => name.includes(infix)) ||
  (name.startsWith(TEST_PYTHON_PREFIX) && name.endsWith(TEST_PYTHON_EXTENSION));

export const isTestRiskPath = (path: string): boolean =>
  isInTestDirectory(path) || hasTestName(asciiLower(pathBaseName(path)));
