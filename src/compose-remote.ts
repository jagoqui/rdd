import type { RemoteComposition } from '#compose.model.ts';
import type { RemoteSession } from '#compose-server.model.ts';
import { ensureFreshMirror } from '#mirror/application/ensure-fresh-mirror/ensure-fresh-mirror.ts';
import { createRoutedRepositoryFs } from '#mirror/infrastructure/routed-repository-fs/routed-repository-fs.adapter.ts';
import { createTunnelStoreLock } from '#review-state/infrastructure/tunnel-store-lock/tunnel-store-lock.adapter.ts';
import { createTunnelExclusiveFileWriter } from '#tunnel/infrastructure/tunnel-exclusive-file-writer/tunnel-exclusive-file-writer.adapter.ts';
import { createTunnelRepositoryFs } from '#tunnel/infrastructure/tunnel-repository-fs/tunnel-repository-fs.adapter.ts';
import { createVerifiedWriteBackChannel } from '#tunnel/infrastructure/verified-write-back-channel/verified-write-back-channel.adapter.ts';

const DEFAULT_SYNC_ATTEMPTS = 20;
const DEFAULT_SYNC_INTERVAL_MS = 500;

const wait = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

// A gateway session reads the candidate from its mirror and keeps RDD state only behind the verified write-back
// channel (PRD §11): confined to the state subtree, hash-checked, never onto a symlink.
export const composeRemote = (session: RemoteSession): RemoteComposition => {
  const channel = createVerifiedWriteBackChannel(session.channel, session.stateRoot);
  const sync = session.sync;
  return {
    fs: createRoutedRepositoryFs({
      mirror: session.mirror,
      state: createTunnelRepositoryFs(channel),
      stateRoot: session.stateRoot,
    }),
    writer: createTunnelExclusiveFileWriter(channel),
    remote: {
      mirror: {
        ensureFresh: () =>
          ensureFreshMirror({
            gateway: session.gateway,
            attempts: sync?.attempts ?? DEFAULT_SYNC_ATTEMPTS,
            intervalMs: sync?.intervalMs ?? DEFAULT_SYNC_INTERVAL_MS,
            sleep: sync?.sleep ?? wait,
          }),
      },
      lock: (lockPath) => createTunnelStoreLock({ channel, lockPath }),
    },
  };
};
