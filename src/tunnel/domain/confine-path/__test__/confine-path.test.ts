import { confinePath } from '#tunnel/domain/confine-path/confine-path.ts';
import { TunnelPathEscape } from '#tunnel/domain/tunnel-path-escape/tunnel-path-escape.error.ts';

const ROOT = '/repo/.git/rdd';

describe('confinePath', () => {
  it('accepts the root and anything below it, returning the normalized path', () => {
    expect(confinePath(ROOT, '/repo/.git/rdd')).toBe('/repo/.git/rdd');
    expect(confinePath(ROOT, '/repo/.git/rdd/')).toBe('/repo/.git/rdd');
    expect(confinePath(ROOT, '/repo/.git/rdd/v2/a/./b.json')).toBe('/repo/.git/rdd/v2/a/b.json');
    expect(confinePath(ROOT, '/repo/.git/rdd/v2/../v2/x')).toBe('/repo/.git/rdd/v2/x');
  });

  it('refuses a path that climbs out with ..', () => {
    expect(() => confinePath(ROOT, '/repo/.git/rdd/../config')).toThrow(TunnelPathEscape);
    expect(() => confinePath(ROOT, '/repo/.git/rdd/v2/../../../etc/passwd')).toThrow(TunnelPathEscape);
  });

  it('refuses a sibling that only shares the prefix, and other roots', () => {
    expect(() => confinePath(ROOT, '/repo/.git/rdd-evil/x')).toThrow(TunnelPathEscape);
    expect(() => confinePath(ROOT, '/repo/.git')).toThrow(TunnelPathEscape);
    expect(() => confinePath(ROOT, '/etc/passwd')).toThrow(TunnelPathEscape);
  });

  it('refuses a relative path against an absolute root, and a NUL byte', () => {
    expect(() => confinePath(ROOT, 'repo/.git/rdd/x')).toThrow(TunnelPathEscape);
    expect(() => confinePath(ROOT, '/repo/.git/rdd/x\0/../../y')).toThrow(TunnelPathEscape);
    expect(() => confinePath(ROOT, '/repo/.git/rdd/a\0b')).toThrow(TunnelPathEscape);
  });

  it('treats Windows separators and drive letters like the posix form', () => {
    expect(confinePath('C:\\repo\\.git\\rdd', 'C:\\repo\\.git\\rdd\\v2\\a.json')).toBe('C:/repo/.git/rdd/v2/a.json');
    expect(() => confinePath('C:\\repo\\.git\\rdd', 'C:\\repo\\.git\\rdd\\..\\config')).toThrow(TunnelPathEscape);
    expect(() => confinePath('C:\\repo\\.git\\rdd', 'D:\\repo\\.git\\rdd\\x')).toThrow(TunnelPathEscape);
  });

  it('names the offending path in the error and gives it a stable code', () => {
    try {
      confinePath(ROOT, '/etc/passwd');
      expect.unreachable();
    } catch (error) {
      expect(error).toMatchObject({ code: 'tunnel_path_escape', message: expect.stringContaining('/etc/passwd') });
    }
  });
});
