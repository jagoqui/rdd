import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';

// Publishing a file that must not be replaced is one atomic connector operation, the remote counterpart of link(2).
export const createTunnelExclusiveFileWriter = (channel: WriteBackChannel): ExclusiveFileWriter => ({
  writeFileExclusive: (path, data) => channel.writeExclusive(path, data),
});
