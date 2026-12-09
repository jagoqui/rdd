import type { Lease, LeaseMode } from '#shared/application/ports/write-back-channel.port.ts';

export interface LeaseTable {
  readonly acquire: (path: string, mode: LeaseMode, ttlMs: number) => Lease | undefined;
  readonly renew: (lease: Lease, ttlMs: number) => boolean;
  readonly release: (lease: Lease) => void;
}
