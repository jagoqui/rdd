import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface RepositoryPortsOptions {
  readonly fs: RepositoryFs;
  readonly stateFs?: RepositoryFs;
}
