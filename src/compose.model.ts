import type { StartMirrorGate } from '#review-start/application/ports/start-mirror-gate.port.ts';
import type { StoreLock } from '#review-state/application/ports/store-lock.port.ts';
import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { TelemetrySink } from '#telemetry/application/ports/telemetry-sink.port.ts';

// What changes when the candidate is read from a gateway mirror: START waits for a fresh mirror, and the store lock is
// a lease on the user's machine instead of a file next to the state.
export interface RemoteReviewPorts {
  readonly mirror: StartMirrorGate;
  readonly lock: (lockPath: string) => StoreLock;
}

export interface RemoteComposition {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
  readonly remote: RemoteReviewPorts;
}

export interface ReviewPortsOptions {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly worktree: string;
  readonly clock: Clock;
  // The one credentials object shared by START, capabilities and the capture runner; absent means the environment only.
  readonly credentials?: ReviewerCredentials;
  readonly remote?: RemoteReviewPorts;
}

export interface CapturePortsOptions extends ReviewPortsOptions {
  readonly fetch: typeof fetch;
  // RF-O: where role runs are reported; absent means nothing is reported.
  readonly telemetry?: TelemetrySink;
}

// Where the user's own git configuration and global excludes file are looked up.
export interface GlobalExcludesEnvironment {
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
}
