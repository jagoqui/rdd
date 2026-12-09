import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

export interface TunnelStoreLockOptions {
  readonly channel: WriteBackChannel;
  readonly lockPath: string;
  // How long a lease lives without renewal; it must outlast the operation it guards.
  readonly ttlMs?: number;
  readonly timeoutMs?: number;
  readonly pollMs?: number;
  // How often a held lease is renewed; defaults to a third of `ttlMs`.
  readonly renewEveryMs?: number;
  // Runs `tick` every `ms` until the returned function is called; injectable so tests need no real timers.
  readonly every?: (tick: () => void, ms: number) => () => void;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}
