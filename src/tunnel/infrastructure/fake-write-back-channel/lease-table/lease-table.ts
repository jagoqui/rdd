import { randomUUID } from 'node:crypto';

import type { Lease } from '#shared/application/ports/write-back-channel.port.ts';
import type { LeaseTable } from '#tunnel/infrastructure/fake-write-back-channel/lease-table/lease-table.model.ts';

interface Held {
  readonly lease: Lease;
  expiresAt: number;
}

// Leases expire by themselves: a holder that never comes back cannot block a path forever.
export const createLeaseTable = (now: () => number): LeaseTable => {
  const leases = new Map<string, Array<Held>>();
  const live = (path: string): Array<Held> => {
    const current = (leases.get(path) ?? []).filter(({ expiresAt }) => expiresAt > now());
    leases.set(path, current);
    return current;
  };
  return {
    acquire: (path, mode, ttlMs) => {
      const holders = live(path);
      const free = holders.length === 0 || (mode === 'shared' && holders.every(({ lease }) => lease.mode === 'shared'));
      if (!free) {
        return undefined;
      }
      const lease: Lease = { id: randomUUID(), path, mode };
      leases.set(path, [...holders, { lease, expiresAt: now() + ttlMs }]);
      return lease;
    },
    renew: (lease, ttlMs) => {
      const held = live(lease.path).find((candidate) => candidate.lease.id === lease.id);
      if (held === undefined) {
        return false;
      }
      held.expiresAt = now() + ttlMs;
      return true;
    },
    release: (lease) => {
      leases.set(
        lease.path,
        (leases.get(lease.path) ?? []).filter((held) => held.lease.id !== lease.id),
      );
    },
  };
};
