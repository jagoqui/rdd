export interface StoreLock {
  readonly withLock: <T>(operation: () => Promise<T>) => Promise<T>;
}
