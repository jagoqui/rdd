import type { RefusalDetails, UnsupportedFeature } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

const describeRefusal = (
  feature: UnsupportedFeature,
  paths: ReadonlyArray<string>,
  detail: string | undefined,
): string => {
  const detailSuffix = detail ? ` [${detail}]` : '';
  const pathsSuffix = paths.length > 0 ? ` (paths: ${paths.join(', ')})` : '';
  return `repository feature not supported: ${feature}${detailSuffix}${pathsSuffix}`;
};

export class RepositoryFeatureUnsupportedError extends Error {
  readonly code = 'repository_feature_unsupported';
  readonly feature: UnsupportedFeature;
  readonly paths: ReadonlyArray<string>;
  readonly detail: string | undefined;

  constructor(feature: UnsupportedFeature, details: RefusalDetails = {}) {
    const paths = details.paths ?? [];
    super(describeRefusal(feature, paths, details.detail));
    this.name = 'RepositoryFeatureUnsupportedError';
    this.feature = feature;
    this.paths = paths;
    this.detail = details.detail;
  }
}
