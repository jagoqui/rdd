import { breakMarkerPath } from '#review-state/infrastructure/lock-break/break-marker-path/break-marker-path.ts';

describe('breakMarkerPath', () => {
  it('names the marker after the lock, the stale owner text and the generation', () => {
    expect(breakMarkerPath('/store/LOCK', 'stale', 2)).toMatch(/^\/store\/LOCK\.break-[0-9a-f]{16}\.2$/u);
  });

  it('is stable for the same stale owner and generation', () => {
    expect(breakMarkerPath('/store/LOCK', 'stale', 0)).toBe(breakMarkerPath('/store/LOCK', 'stale', 0));
  });

  it('differs per stale owner text and per generation', () => {
    const paths = [
      breakMarkerPath('/store/LOCK', 'stale', 0),
      breakMarkerPath('/store/LOCK', 'other', 0),
      breakMarkerPath('/store/LOCK', 'stale', 1),
    ];

    expect(new Set(paths).size).toBe(3);
  });
});
