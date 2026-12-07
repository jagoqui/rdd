import { parsePathReference } from '#review-capture/domain/admission/parse-path-reference/parse-path-reference.ts';

const bare = (value: string) => parsePathReference({ value, quoted: false });
const quoted = (value: string) => parsePathReference({ value, quoted: true });

describe('parsePathReference', () => {
  it.each([
    ['main.go:42', 'main.go'],
    ['internal/a.go:7', 'internal/a.go'],
    ['secret.go:42', 'secret.go'],
    ['(internal/a.go:7).', 'internal/a.go'],
    ['<internal/a.go:7>,', 'internal/a.go'],
    ['[a/b.go:1];', 'a/b.go'],
  ])('reads the bare token %s as a path', (value, path) => {
    expect(bare(value)).toEqual({ kind: 'path', path });
  });

  it.each([
    ['docs/naïve guide.md:9', 'docs/naïve guide.md'],
    ['Makefile:12', 'Makefile'],
    ['Dockerfile:12', 'Dockerfile'],
  ])('reads the quoted token %s as a path, extensionless roots included', (value, path) => {
    expect(quoted(value)).toEqual({ kind: 'path', path });
  });

  it.each([
    'sha256:1234567890123456789012345678901234567890123456789012345678901234',
    '2026-07-22T12:34:56Z',
    '2026-07-22T12:34:56',
    'status:500',
    '127.0.0.1:8000',
    '[::1]:8000',
    'api.example.test:8000x',
    'https://example.test/internal/secret.go:42',
    'http://127.0.0.1:8080/path',
    'a.go:0',
    'a.go:000',
    'a.go:',
    ':7',
    'plain',
    'diff:',
  ])('ignores %s', (value) => {
    expect(bare(value)).toEqual({ kind: 'none' });
  });

  it('ignores an extensionless bare root name', () => {
    expect(bare('Makefile:12')).toEqual({ kind: 'none' });
  });

  it.each(['/tmp/secret.go:42', '../secret.go:42', './secret.go:42', 'a//b.go:3', 'a\\b.go:3'])(
    'marks %s as a malformed path',
    (value) => {
      expect(bare(value)).toEqual({ kind: 'malformed' });
    },
  );

  it('does not strip punctuation from a quoted token', () => {
    expect(quoted('a.go:7.')).toEqual({ kind: 'none' });
  });
});
