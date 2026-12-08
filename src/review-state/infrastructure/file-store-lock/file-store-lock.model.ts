export interface FileStoreLockOptions {
  readonly lockPath: string;
  readonly ownerId?: string;
  readonly timeoutMs?: number;
  readonly pollMs?: number;
  readonly graceMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
  readonly now?: () => number;
}

export interface LockOwner {
  readonly pid: number;
  readonly host: string;
  readonly token: string;
}

export interface StalenessClock {
  readonly now: () => number;
  readonly graceMs: number;
}
