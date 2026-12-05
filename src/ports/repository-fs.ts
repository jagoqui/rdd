// Injectable file-system port (PRD §7, RepositoryPort / AuthorityStorePort).
// The same git code runs over the local disk, the gateway mirror, or a
// simulated remote FS. Paths are absolute, platform-native.

export interface FileStat {
  kind: 'file' | 'directory' | 'symlink' | 'other';
  /** Raw st_mode, including permission bits. */
  mode: number;
  /** The fields git stores in index entries, truncated to 32 bits like git. */
  size: number;
  ino: number;
  uid: number;
  gid: number;
  dev: number;
  mtimeSec: number;
  mtimeNsec: number;
  ctimeSec: number;
  ctimeNsec: number;
}

export interface RepositoryFs {
  readFile(path: string): Promise<Uint8Array>;
  /** Resolves `undefined` when the path does not exist. */
  readFileIfExists(path: string): Promise<Uint8Array | undefined>;
  /** Resolves `undefined` when the path or a parent does not exist. */
  lstat(path: string): Promise<FileStat | undefined>;
  readlink(path: string): Promise<string>;
  readdir(path: string): Promise<string[]>;
  mkdir(path: string): Promise<void>;
  /** Atomic replace: temp file, fsync, rename (PRD §10). */
  writeFileAtomic(path: string, data: Uint8Array): Promise<void>;
}
