import { normalizeReviewerApiKey } from '#reviewer-backend/domain/reviewer-api-key/normalize-reviewer-api-key.ts';

describe('normalizeReviewerApiKey', () => {
  it('trims a printable key', () => {
    expect(normalizeReviewerApiKey('  sk-1 \n')).toBe('sk-1');
  });

  it.each([undefined, '', '   ', 'sk\nX', 'sk-☃', 'sk with space', 'sk\tX'])('has no key for %j', (value) => {
    expect(normalizeReviewerApiKey(value)).toBeUndefined();
  });
});
