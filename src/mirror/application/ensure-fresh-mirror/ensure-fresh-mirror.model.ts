import type { MirrorGateway } from '#mirror/application/ports/mirror-gateway.port.ts';

export type MirrorStaleReason = 'mirror_behind_worktree' | 'mirror_sync_timeout' | 'mirror_status_unavailable';

export type MirrorFreshness =
  | { readonly kind: 'fresh' }
  | { readonly kind: 'stale'; readonly reason: MirrorStaleReason };

export interface EnsureFreshMirrorOptions {
  readonly gateway: MirrorGateway;
  readonly attempts: number;
  readonly intervalMs: number;
  readonly sleep: (ms: number) => Promise<void>;
}
