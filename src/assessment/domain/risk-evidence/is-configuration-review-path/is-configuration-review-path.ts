import { pathBaseName } from '#assessment/domain/risk-evidence/path-base-name/path-base-name.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import {
  CONFIGURATION_BASE_NAMES,
  CONFIGURATION_EXTENSIONS,
  DOT_ENV_BASE_NAME,
  DOT_ENV_VARIANT_PREFIX,
} from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

export const isConfigurationReviewPath = (path: string): boolean => {
  const baseName = pathBaseName(path).toLowerCase();
  return (
    baseName === DOT_ENV_BASE_NAME ||
    baseName.startsWith(DOT_ENV_VARIANT_PREFIX) ||
    CONFIGURATION_BASE_NAMES.has(baseName) ||
    CONFIGURATION_EXTENSIONS.has(pathExtension(path).toLowerCase())
  );
};
