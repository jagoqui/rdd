import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface LocalWorkspaceModeSettingsOptions {
  readonly fs: RepositoryFs;
  readonly settingsDir?: string;
}
