export type FileKind = 'file' | 'directory' | 'symlink' | 'other';

export interface StatData {
  readonly size: number;
  readonly ino: number;
  readonly uid: number;
  readonly gid: number;
  readonly dev: number;
  readonly mtimeSec: number;
  readonly mtimeNsec: number;
  readonly ctimeSec: number;
  readonly ctimeNsec: number;
}

export interface FileStat extends StatData {
  readonly kind: FileKind;
  readonly mode: number;
}
