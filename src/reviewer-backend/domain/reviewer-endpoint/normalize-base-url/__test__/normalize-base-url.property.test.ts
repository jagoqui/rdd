import fc from 'fast-check';

import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';

const candidates = fc.oneof(
  fc.string(),
  fc.webUrl({ withQueryParameters: false, withFragments: false }),
  fc.constantFrom(
    'http://localhost:11434/v1/',
    'https://API.example.org//v1//',
    'http://[::1]:80/a',
    ' https://x.org/ ',
  ),
);

describe('normalizeBaseUrl properties', () => {
  it('never throws and answers valid or invalid', () => {
    fc.assert(
      fc.property(candidates, (raw) => {
        expect(['valid', 'invalid']).toContain(normalizeBaseUrl(raw).kind);
      }),
    );
  });

  it('is idempotent on its own valid output', () => {
    fc.assert(
      fc.property(candidates, (raw) => {
        const first = normalizeBaseUrl(raw);
        if (first.kind === 'valid') {
          expect(normalizeBaseUrl(first.baseUrl)).toEqual(first);
          expect(first.baseUrl.endsWith('/')).toBe(false);
        }
      }),
    );
  });
});
