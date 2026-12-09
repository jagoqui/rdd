import type {
  EnsureFreshMirrorOptions,
  MirrorFreshness,
} from '#mirror/application/ensure-fresh-mirror/ensure-fresh-mirror.model.ts';
import type { MirrorStatus } from '#mirror/application/ports/mirror-gateway.port.ts';

const FRESH: MirrorFreshness = { kind: 'fresh' };

const statusOf = async (options: EnsureFreshMirrorOptions): Promise<MirrorStatus | undefined> =>
  options.gateway.status().catch(() => undefined);

// A stale mirror asks the gateway for one sync and polls for it; anything short of a confirmed fresh mirror, including
// a gateway that cannot answer, is stale: a copy that cannot be vouched for is never frozen.
export const ensureFreshMirror = async (options: EnsureFreshMirrorOptions): Promise<MirrorFreshness> => {
  const first = await statusOf(options);
  if (first === undefined) {
    return { kind: 'stale', reason: 'mirror_status_unavailable' };
  }
  if (first.state === 'fresh') {
    return FRESH;
  }
  const requested = await options.gateway.requestSync().then(
    () => true,
    () => false,
  );
  if (!requested) {
    return { kind: 'stale', reason: 'mirror_behind_worktree' };
  }
  for (let attempt = 0; attempt < options.attempts; attempt += 1) {
    await options.sleep(options.intervalMs);
    const current = await statusOf(options);
    if (current?.state === 'fresh') {
      return FRESH;
    }
  }
  return { kind: 'stale', reason: 'mirror_sync_timeout' };
};
