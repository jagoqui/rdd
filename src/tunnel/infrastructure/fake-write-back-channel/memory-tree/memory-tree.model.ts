import type { ChannelEntry } from '#shared/application/ports/write-back-channel.port.ts';

export interface MemoryTree {
  readonly get: (path: string) => Uint8Array | undefined;
  readonly put: (path: string, bytes: Uint8Array) => void;
  readonly stat: (path: string) => ChannelEntry | undefined;
  readonly list: (path: string) => Array<string> | undefined;
  readonly mkdirp: (path: string) => void;
  readonly rename: (from: string, to: string) => boolean;
  readonly remove: (path: string) => void;
}
