// Typed refusal for repository features the JS git layer does not reproduce
// byte-for-byte (PRD Q08). Refusing is mandatory: an approximated candidate
// would carry an identity that native git would not produce.
export type UnsupportedFeature =
  | 'split-index'
  | 'sparse-index'
  | 'index-extension'
  | 'index-version'
  | 'skip-worktree'
  | 'filter'
  | 'ident'
  | 'working-tree-encoding'
  | 'object-format'
  | 'non-utf8-path';

export class RepositoryFeatureUnsupportedError extends Error {
  readonly code = 'repository_feature_unsupported';
  readonly feature: UnsupportedFeature;
  readonly paths: readonly string[];
  readonly detail: string | undefined;

  constructor(feature: UnsupportedFeature, options: { paths?: readonly string[]; detail?: string } = {}) {
    const paths = options.paths ?? [];
    const suffix = paths.length > 0 ? ` (paths: ${paths.join(', ')})` : '';
    super(`repository feature not supported: ${feature}${options.detail ? ` [${options.detail}]` : ''}${suffix}`);
    this.name = 'RepositoryFeatureUnsupportedError';
    this.feature = feature;
    this.paths = paths;
    this.detail = options.detail;
  }
}

export class RepositoryLayoutError extends Error {
  readonly code = 'repository_layout_invalid';

  constructor(message: string) {
    super(message);
    this.name = 'RepositoryLayoutError';
  }
}
