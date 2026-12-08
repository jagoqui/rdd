import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface LocalGlobalModeSettingsOptions {
  readonly fs: RepositoryFs;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
}
