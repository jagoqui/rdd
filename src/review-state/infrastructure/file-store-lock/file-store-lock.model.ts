export interface FileStoreLockOptions {
  readonly lockPath: string;
  readonly ownerId?: string;
  readonly timeoutMs?: number;
  readonly pollMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
}

export interface LockOwner {
  readonly pid: number;
  readonly host: string;
  readonly token: string;
}
