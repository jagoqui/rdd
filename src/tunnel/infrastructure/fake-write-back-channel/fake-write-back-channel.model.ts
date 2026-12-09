import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

export interface FakeWriteBackChannelOptions {
  // Simulated round trip per call.
  readonly latencyMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  // Drives lease expiry; tests pass a manual clock.
  readonly now?: () => number;
  // Returning an error makes that call fail before it touches anything, like a dropped tunnel.
  readonly fail?: (operation: string, path: string) => Error | undefined;
}

export interface FakeWriteBackChannel extends WriteBackChannel {
  readonly stats: () => { readonly calls: number; readonly byOperation: Readonly<Record<string, number>> };
}
