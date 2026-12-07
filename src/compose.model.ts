import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface ReviewPortsOptions {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly worktree: string;
  readonly clock: Clock;
}

export interface CapturePortsOptions extends ReviewPortsOptions {
  readonly fetch: typeof fetch;
}
