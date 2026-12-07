import { parseInvalidateRequest } from '#review-invalidate/domain/invalidate-request/parse-invalidate-request/parse-invalidate-request.ts';

const valid = { lineage: 'review-abc', expectedRevision: `sha256:${'b'.repeat(64)}`, reason: 'wrong target' };

describe('parseInvalidateRequest', () => {
  it('accepts the three values and trims the reason', () => {
    expect(parseInvalidateRequest({ ...valid, reason: '  wrong target  ' })).toEqual({ kind: 'valid', request: valid });
  });

  it.each([
    ['lineage', { lineage: undefined }],
    ['lineage', { lineage: '../x' }],
    ['expected-revision', { expectedRevision: undefined }],
    ['expected-revision', { expectedRevision: 'sha256:abc' }],
    ['reason', { reason: undefined }],
    ['reason', { reason: '   ' }],
    ['reason', { reason: 'two\nlines' }],
    ['reason', { reason: 'x'.repeat(501) }],
  ])('names the %s field when it is missing or malformed', (field, override) => {
    expect(parseInvalidateRequest({ ...valid, ...override })).toEqual({ kind: 'invalid', field });
  });

  it('accepts a reason of exactly 500 bytes', () => {
    expect(parseInvalidateRequest({ ...valid, reason: 'x'.repeat(500) }).kind).toBe('valid');
  });
});
