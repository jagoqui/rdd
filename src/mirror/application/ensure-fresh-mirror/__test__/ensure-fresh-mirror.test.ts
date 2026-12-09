import { ensureFreshMirror } from '#mirror/application/ensure-fresh-mirror/ensure-fresh-mirror.ts';
import type { MirrorGateway, MirrorStatus } from '#mirror/application/ports/mirror-gateway.port.ts';

const STALE: MirrorStatus = { state: 'stale' };
const FRESH: MirrorStatus = { state: 'fresh' };

const setup = (statuses: ReadonlyArray<MirrorStatus | Error>, requestSync = vi.fn(async () => undefined)) => {
  const queue = [...statuses];
  const status = vi.fn(async (): Promise<MirrorStatus> => {
    const next = queue.length > 1 ? queue.shift() : queue[0];
    if (next instanceof Error) {
      throw next;
    }
    return next ?? STALE;
  });
  const gateway: MirrorGateway = { status, requestSync };
  const sleep = vi.fn(async () => undefined);
  return { gateway, status, requestSync, sleep, options: { gateway, attempts: 3, intervalMs: 50, sleep } };
};

describe('ensureFreshMirror', () => {
  it('accepts a fresh mirror without asking for a sync', async () => {
    const { options, requestSync, sleep } = setup([FRESH]);

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'fresh' });
    expect(requestSync).not.toHaveBeenCalled();
    expect(sleep).not.toHaveBeenCalled();
  });

  it('asks for one sync and accepts the mirror once it turns fresh', async () => {
    const { options, requestSync, sleep } = setup([STALE, STALE, FRESH]);

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'fresh' });
    expect(requestSync).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(50);
  });

  it('is stale with a timeout reason when the sync never arrives', async () => {
    const { options, status } = setup([STALE]);

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'stale', reason: 'mirror_sync_timeout' });
    expect(status).toHaveBeenCalledTimes(4);
  });

  it('is stale when the gateway refuses the sync request', async () => {
    const { options, sleep } = setup(
      [STALE],
      vi.fn(async () => {
        throw new Error('refused');
      }),
    );

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'stale', reason: 'mirror_behind_worktree' });
    expect(sleep).not.toHaveBeenCalled();
  });

  it('fails closed when the gateway cannot report the status at all', async () => {
    const { options, requestSync } = setup([new Error('down')]);

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'stale', reason: 'mirror_status_unavailable' });
    expect(requestSync).not.toHaveBeenCalled();
  });

  it('keeps polling through a status error after the sync was requested', async () => {
    const { options } = setup([STALE, new Error('blip'), FRESH]);

    await expect(ensureFreshMirror(options)).resolves.toEqual({ kind: 'fresh' });
  });
});
