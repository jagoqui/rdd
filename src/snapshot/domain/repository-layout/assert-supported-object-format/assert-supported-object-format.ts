import type { GitConfig } from '#snapshot/domain/git-config/git-config.model.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';

export const assertSupportedObjectFormat = (config: GitConfig): void => {
  const objectFormat = config.get('extensions', 'objectFormat')?.toLowerCase() ?? 'sha1';
  if (objectFormat !== 'sha1') {
    throw new RepositoryFeatureUnsupportedError('object-format', { detail: objectFormat });
  }
};
