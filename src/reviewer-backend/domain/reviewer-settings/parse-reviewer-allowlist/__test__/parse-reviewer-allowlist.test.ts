import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';
import { parseReviewerAllowlist } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-allowlist/parse-reviewer-allowlist.ts';
import { ALLOWLIST_BASE_URLS_KEY } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';

vi.mock('#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts');

describe('parseReviewerAllowlist', () => {
  beforeEach(() => {
    vi.mocked(normalizeBaseUrl).mockImplementation((raw) =>
      raw.startsWith('bad') ? { kind: 'invalid' } : { kind: 'valid', baseUrl: `norm:${raw}` },
    );
  });

  it('reports an absent allowlist for undefined', () => {
    expect(parseReviewerAllowlist(undefined)).toEqual({ kind: 'absent' });
  });

  it.each([null, 'x', 1, []])('marks %j as invalid', (raw) => {
    expect(parseReviewerAllowlist(raw)).toEqual({ kind: 'invalid' });
  });

  it('normalizes the base URLs and keeps the models', () => {
    expect(parseReviewerAllowlist({ [ALLOWLIST_BASE_URLS_KEY]: ['a', 'b'], models: ['m1', 'm2'], extra: 1 })).toEqual({
      kind: 'valid',
      value: { baseUrls: ['norm:a', 'norm:b'], models: ['m1', 'm2'] },
    });
  });

  it('treats a present allowlist without lists as empty lists', () => {
    expect(parseReviewerAllowlist({})).toEqual({ kind: 'valid', value: { baseUrls: [], models: [] } });
  });

  it('fails when one base URL is invalid', () => {
    expect(parseReviewerAllowlist({ [ALLOWLIST_BASE_URLS_KEY]: ['a', 'bad'] })).toEqual({ kind: 'invalid' });
  });

  it.each([
    { [ALLOWLIST_BASE_URLS_KEY]: 'a' },
    { [ALLOWLIST_BASE_URLS_KEY]: [1] },
    { [ALLOWLIST_BASE_URLS_KEY]: null },
    { models: 'm' },
    { models: [1] },
    { models: null },
    { models: ['m', 2] },
  ])('fails on the wrong types in %j', (raw) => {
    expect(parseReviewerAllowlist(raw)).toEqual({ kind: 'invalid' });
  });
});
