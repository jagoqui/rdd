import { ReviewStoreLockTimeout } from '#review-state/domain/review-store-lock-timeout/review-store-lock-timeout.error.ts';

describe('ReviewStoreLockTimeout', () => {
  it('is a typed error with a stable code that names the lock and the wait', () => {
    const error = new ReviewStoreLockTimeout('/git/rdd/LOCK', 2000);

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('review_store_lock_timeout');
    expect(error.name).toBe('ReviewStoreLockTimeout');
    expect(error.message).toBe('review store lock /git/rdd/LOCK was not released within 2000 ms');
  });
});
