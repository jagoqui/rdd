import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import type { ChannelEntry, WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';
import type { FileStat } from '#shared/domain/file-stat/file-stat.model.ts';

const FILE_MODE = 0o444;
const DIRECTORY_MODE = 0o755;

const errorWithCode = (code: string, operation: string, path: string): Error =>
  Object.assign(new Error(`${code}: ${operation} ${path}`), { code });

// The state subtree has no inode data on the other side of the tunnel, so those fields are zero.
const toFileStat = ({ kind, size }: ChannelEntry): FileStat => ({
  kind,
  mode: kind === 'file' ? FILE_MODE : DIRECTORY_MODE,
  size,
  ino: 0,
  uid: 0,
  gid: 0,
  dev: 0,
  mtimeSec: 0,
  mtimeNsec: 0,
  ctimeSec: 0,
  ctimeNsec: 0,
});

// `RepositoryFs` over the write-back channel: errors carry the same codes the Node adapter raises, so the stores built
// on the port cannot tell the two apart.
export const createTunnelRepositoryFs = (channel: WriteBackChannel): RepositoryFs => ({
  readFile: async (path) => {
    const read = await channel.read(path);
    if (read === undefined) {
      throw errorWithCode('ENOENT', 'open', path);
    }
    return read.bytes;
  },
  readFileIfExists: async (path) => (await channel.read(path))?.bytes,
  lstat: async (path) => {
    const entry = await channel.stat(path);
    return entry === undefined ? undefined : toFileStat(entry);
  },
  // The state subtree holds no symlinks, so there is never a link to read.
  readlink: async (path) => {
    throw errorWithCode('EINVAL', 'readlink', path);
  },
  readdir: async (path) => {
    const names = await channel.list(path);
    if (names === undefined) {
      throw errorWithCode('ENOENT', 'scandir', path);
    }
    return names;
  },
  mkdir: (path) => channel.mkdirp(path),
  writeFileAtomic: async (path, data) => {
    await channel.writeAtomic(path, data);
  },
  removeTree: (path) => channel.remove(path),
});
