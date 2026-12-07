import { createHash } from 'node:crypto';

import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';

describe('digestText', () => {
  it('answers the sha256 of the text with the sha256 prefix', () => {
    expect(digestText('abc')).toBe(`sha256:${createHash('sha256').update('abc').digest('hex')}`);
  });

  it('digests the utf8 bytes', () => {
    expect(digestText('ñ')).toBe(`sha256:${createHash('sha256').update(Buffer.from('ñ', 'utf8')).digest('hex')}`);
  });
});
