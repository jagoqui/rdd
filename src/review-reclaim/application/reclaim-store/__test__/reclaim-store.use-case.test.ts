import type { ReclaimPorts } from '#review-reclaim/application/ports/reclaim-ports.port.ts';
import { reclaimIncompleteStore } from '#review-reclaim/application/reclaim-store/reclaim-store.use-case.ts';
import type { ResidueEntry } from '#review-reclaim/domain/judge-residue/judge-residue.model.ts';

const raw = { lineage: 'l-1', reason: 'crash', actor: 'me' };

const portsOver = (entries: ReadonlyArray<ResidueEntry> | undefined) => {
  const quarantine = vi.fn(async () => '/q/l-1');
  const locked = { count: 0 };
  const ports: ReclaimPorts = {
    lock: {
      withLock: (operation) => {
        locked.count += 1;
        return operation();
      },
    },
    residue: { inspect: async () => entries, quarantine },
    clock: { now: () => new Date('2026-12-23T10:00:00.000Z') },
  };
  return { ports, quarantine, locked };
};

describe('reclaimIncompleteStore', () => {
  it('refuses a malformed request before taking the lock', async () => {
    const { ports, locked } = portsOver([]);

    await expect(reclaimIncompleteStore(ports, { ...raw, actor: '' })).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'actor',
    });
    expect(locked.count).toBe(0);
  });

  it('refuses a lineage with no directory', async () => {
    const { ports, quarantine } = portsOver(undefined);

    await expect(reclaimIncompleteStore(ports, raw)).resolves.toEqual({ kind: 'refused', reason: 'authority_absent' });
    expect(quarantine).not.toHaveBeenCalled();
  });

  it('refuses a directory that holds authority and moves nothing', async () => {
    const { ports, quarantine } = portsOver([{ name: 'review-state.json', kind: 'file' }]);

    await expect(reclaimIncompleteStore(ports, raw)).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_present',
    });
    expect(quarantine).not.toHaveBeenCalled();
  });

  it('quarantines an incomplete directory under the lock and answers the published wire', async () => {
    const { ports, quarantine, locked } = portsOver([{ name: 'stray', kind: 'file' }]);

    const outcome = await reclaimIncompleteStore(ports, raw);

    expect(locked.count).toBe(1);
    expect(quarantine).toHaveBeenCalledWith(
      { lineage: 'l-1', reason: 'crash', actor: 'me' },
      ['stray'],
      '2026-12-23T10:00:00.000Z',
    );
    expect(outcome).toMatchObject({
      kind: 'reclaimed',
      wire: { lineage_id: 'l-1', quarantine_path: '/q/l-1', residue: ['stray'] },
    });
  });
});
