export class ReviewStoreLockTimeout extends Error {
  readonly code = 'review_store_lock_timeout';

  constructor(lockPath: string, timeoutMs: number) {
    super(`review store lock ${lockPath} was not released within ${timeoutMs} ms`);
    this.name = 'ReviewStoreLockTimeout';
  }
}
