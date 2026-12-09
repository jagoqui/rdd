import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { TelemetrySink } from '#telemetry/application/ports/telemetry-sink.port.ts';

export interface ReviewPortsOptions {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly worktree: string;
  readonly clock: Clock;
  // The one credentials object shared by START, capabilities and the capture runner; absent means the environment only.
  readonly credentials?: ReviewerCredentials;
}

export interface CapturePortsOptions extends ReviewPortsOptions {
  readonly fetch: typeof fetch;
  // RF-O: where role runs are reported; absent means nothing is reported.
  readonly telemetry?: TelemetrySink;
}
