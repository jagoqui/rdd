import { formatRenameName } from '#review-capture/domain/patch/format-rename-name/format-rename-name.ts';
import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';

vi.mock('#review-capture/domain/patch/quote-path/quote-path.ts');

describe('formatRenameName', () => {
  beforeEach(() => {
    vi.mocked(quotePath).mockImplementation((path) => (path.includes('"') ? `<${path}>` : path));
  });

  it('shows both names when nothing is shared', () => {
    expect(formatRenameName('old.txt', 'new.txt')).toBe('old.txt => new.txt');
  });

  it('braces the changed directory between a shared prefix and suffix', () => {
    expect(formatRenameName('a/b/c.txt', 'a/d/c.txt')).toBe('a/{b => d}/c.txt');
  });

  it('braces a changed first directory', () => {
    expect(formatRenameName('src/a.txt', 'lib/a.txt')).toBe('{src => lib}/a.txt');
  });

  it('braces a changed file name inside a shared directory', () => {
    expect(formatRenameName('dir/old.txt', 'dir/new.txt')).toBe('dir/{old.txt => new.txt}');
  });

  it('shows an empty side when a directory is added', () => {
    expect(formatRenameName('a/x', 'a/y/x')).toBe('a/{ => y}/x');
  });

  it('shows an empty side when a directory is removed', () => {
    expect(formatRenameName('a/y/x', 'a/x')).toBe('a/{y => }/x');
  });

  it('falls back to the two quoted names when a path needs quoting', () => {
    expect(formatRenameName('a/"x', 'a/y')).toBe('<a/"x> => a/y');
  });
});
