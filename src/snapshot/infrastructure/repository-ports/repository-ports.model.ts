import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';

export interface RepositoryPortsOptions {
  readonly fs: RepositoryFs;
  readonly stateFs?: RepositoryFs;
}
