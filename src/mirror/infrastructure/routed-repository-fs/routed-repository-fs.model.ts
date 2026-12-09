import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface RoutedRepositoryFsOptions {
  // Read-only view of the gateway mirror: sources and the git object database.
  readonly mirror: RepositoryFs;
  // The write-back channel: the only place RDD state is read from or written to.
  readonly state: RepositoryFs;
  // `<git-common-dir>/<ns>` on the user's machine.
  readonly stateRoot: string;
}
