export class ReviewStoreLockLost extends Error {
  readonly code = 'review_store_lock_lost';

  constructor(lockPath: string) {
    super(`review store lock ${lockPath} was lost while the operation ran, so its writes may not be exclusive`);
    this.name = 'ReviewStoreLockLost';
  }
}
