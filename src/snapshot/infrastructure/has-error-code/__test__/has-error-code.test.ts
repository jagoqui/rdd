import { hasErrorCode } from '#snapshot/infrastructure/has-error-code/has-error-code.ts';

describe('hasErrorCode', () => {
  it('matches errors whose string code is in the list', () => {
    expect(hasErrorCode(Object.assign(new Error('x'), { code: 'ENOENT' }), ['ENOENT', 'ENOTDIR'])).toBe(true);
  });

  it.each([
    ['another code', Object.assign(new Error('x'), { code: 'EACCES' })],
    ['a numeric code', Object.assign(new Error('x'), { code: 2 })],
    ['an error without code', new Error('x')],
    ['a plain object', { code: 'ENOENT' }],
  ])('rejects %s', (_, error) => {
    expect(hasErrorCode(error, ['ENOENT'])).toBe(false);
  });
});
