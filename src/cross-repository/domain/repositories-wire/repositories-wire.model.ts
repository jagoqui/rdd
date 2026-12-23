export interface RepositoriesWire {
  readonly schema: 'rdd.review-repositories/v1';
  readonly operation: 'review/list-repositories';
  // Names only: a host path is never published, so a caller can select a repository but not probe the filesystem.
  readonly repositories: ReadonlyArray<{ readonly name: string }>;
}
