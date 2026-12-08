import { asciiLower } from '#assessment/domain/risk-evidence/ascii-lower/ascii-lower.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import {
  SHELL_EXTENSIONS,
  WORKFLOW_DIRECTORY,
  WORKFLOW_EXTENSIONS,
} from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

export const isShellReviewPath = (path: string): boolean => {
  const extension = asciiLower(pathExtension(path));
  return SHELL_EXTENSIONS.has(extension) || (WORKFLOW_EXTENSIONS.has(extension) && path.startsWith(WORKFLOW_DIRECTORY));
};
