export class RepositoryLayoutError extends Error {
  readonly code = 'repository_layout_invalid';

  constructor(message: string) {
    super(message);
    this.name = 'RepositoryLayoutError';
  }
}
