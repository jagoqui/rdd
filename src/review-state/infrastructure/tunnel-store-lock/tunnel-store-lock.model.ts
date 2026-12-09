import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

export interface TunnelStoreLockOptions {
  readonly channel: WriteBackChannel;
  readonly lockPath: string;
  // How long a lease lives without renewal; it must outlast the operation it guards.
  readonly ttlMs?: number;
  readonly timeoutMs?: number;
  readonly pollMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}
