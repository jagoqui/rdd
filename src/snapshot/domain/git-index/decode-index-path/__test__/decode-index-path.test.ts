import { decodeIndexPath } from '#snapshot/domain/git-index/decode-index-path/decode-index-path.ts';

describe('decodeIndexPath', () => {
  it('decodes UTF-8 paths', () => {
    expect(decodeIndexPath(Buffer.from('ñandú/a.txt'))).toBe('ñandú/a.txt');
  });

  it('refuses paths that are not valid UTF-8, naming their bytes', () => {
    expect(() => decodeIndexPath(new Uint8Array([0x61, 0xff]))).toThrow(
      expect.objectContaining({ feature: 'non-utf8-path', detail: '61ff' }),
    );
  });
});
