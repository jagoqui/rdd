// RDD's side of the gateway write-back channel (PRD §11): the one door to the state subtree on the user's machine.
// The wire protocol belongs to the gateway (`tunnel-protocol/`, Q30); this is the shape RDD needs from it, so a real
// connector and the fake one used in tests are interchangeable.
export interface ChannelRead {
  readonly bytes: Uint8Array;
  // Content hash of `bytes` as the connector computed it; a client can compare it with its own.
  readonly hash: string;
}

export interface ChannelEntry {
  readonly kind: 'file' | 'directory' | 'symlink';
  readonly size: number;
}

export type LeaseMode = 'exclusive' | 'shared';

export interface Lease {
  readonly id: string;
  readonly path: string;
  readonly mode: LeaseMode;
}

export interface WriteBackChannel {
  readonly read: (path: string) => Promise<ChannelRead | undefined>;
  readonly stat: (path: string) => Promise<ChannelEntry | undefined>;
  readonly list: (path: string) => Promise<Array<string> | undefined>;
  readonly mkdirp: (path: string) => Promise<void>;
  readonly writeAtomic: (path: string, bytes: Uint8Array) => Promise<{ readonly hash: string }>;
  // Creates the file only when the path is free, as one atomic connector operation; false when it already exists.
  readonly writeExclusive: (path: string, bytes: Uint8Array) => Promise<boolean>;
  // Moves a file within the state subtree, replacing the target atomically; false when the source is missing.
  readonly rename: (from: string, to: string) => Promise<boolean>;
  // Removes a file or a whole directory tree; a missing path is not an error.
  readonly remove: (path: string) => Promise<void>;
  // Undefined when the lease is held by someone else; the lease expires on its own after `ttlMs`.
  readonly acquire: (path: string, mode: LeaseMode, ttlMs: number) => Promise<Lease | undefined>;
  // False when the lease already expired or was taken over.
  readonly renew: (lease: Lease, ttlMs: number) => Promise<boolean>;
  readonly release: (lease: Lease) => Promise<void>;
}
