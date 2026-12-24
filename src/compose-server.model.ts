import type { MirrorGateway } from '#mirror/application/ports/mirror-gateway.port.ts';
import type { WorkspaceConnector } from '#mirror/application/ports/workspace-connector.port.ts';
import type { CommandRunner } from '#reviewer-backend/application/ports/command-runner.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

// A gateway session (PRD §11). The wire protocol behind these ports is gateway-owned (Q30); RDD only needs their shape.
export interface RemoteSession {
  // Read-only view of the gateway mirror: sources and the git object database.
  readonly mirror: RepositoryFs;
  // The write-back channel to the user's machine: the only place RDD state is read from or written to.
  readonly channel: WriteBackChannel;
  readonly gateway: MirrorGateway;
  // `<git-common-dir>/<ns>` on the user's machine.
  readonly stateRoot: string;
  // How long START waits for a stale mirror to catch up; defaults to 20 polls, 500 ms apart.
  readonly sync?: {
    readonly attempts: number;
    readonly intervalMs: number;
    readonly sleep: (ms: number) => Promise<void>;
  };
}

export interface ServerFacts {
  readonly workspace: string;
  // Directories whose repositories a review may target besides the workspace (`--allow-root`); absent means none.
  readonly allowRoots?: ReadonlyArray<string>;
  readonly env: Readonly<Record<string, string | undefined>>;
  readonly homeDir: string;
  readonly platform: NodeJS.Platform;
  // The native-command seam of the OS keychain; absent means the real one.
  readonly commandRunner?: CommandRunner;
  // A gateway session reports whether its connector is active (RF-T8); stdio composes none and always has its workspace.
  readonly connector?: WorkspaceConnector;
  // Present when the candidate is read from a gateway mirror; absent means the local worktree (stdio).
  readonly remote?: RemoteSession;
  readonly fetch: typeof fetch;
  readonly packageName: string;
  readonly packageVersion: string;
  readonly entryFile: string | undefined;
  // The single-file HTML of the optional status view (F4); absent means the server never offers one.
  readonly statusViewHtml?: string;
}
