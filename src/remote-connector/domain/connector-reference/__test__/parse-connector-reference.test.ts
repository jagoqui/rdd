import { parseConnectorReference } from '#remote-connector/domain/connector-reference/parse-connector-reference.ts';

describe('parseConnectorReference', () => {
  it.each([undefined, '', '   '])('treats %j as no connector', (value) => {
    expect(parseConnectorReference(value)).toEqual({ kind: 'absent' });
  });

  it.each(['/opt/rdd/connector.mjs', 'C:\\rdd\\connector.mjs', '\\\\host\\share\\connector.mjs'])(
    'accepts the absolute path %s',
    (value) => {
      expect(parseConnectorReference(value)).toEqual({ kind: 'reference', location: value, isUrl: false });
    },
  );

  it('accepts a file URL and keeps it as a URL', () => {
    expect(parseConnectorReference('file:///opt/rdd/connector.mjs')).toEqual({
      kind: 'reference',
      location: 'file:///opt/rdd/connector.mjs',
      isUrl: true,
    });
  });

  it('ignores the whitespace around the value', () => {
    expect(parseConnectorReference('  /opt/rdd/connector.mjs\n')).toEqual({
      kind: 'reference',
      location: '/opt/rdd/connector.mjs',
      isUrl: false,
    });
  });

  it.each(['@vendor/connector', 'my-connector', './connector.mjs', '../connector.mjs', 'connector.mjs'])(
    'refuses %s: a module is never resolved by name or from the working directory',
    (value) => {
      expect(parseConnectorReference(value)).toEqual({ kind: 'invalid', reason: 'not_absolute', value });
    },
  );

  it.each([
    'https://example.com/connector.mjs',
    'http://127.0.0.1/connector.mjs',
    'data:text/javascript,export{}',
    'node:fs',
  ])('refuses the URL %s: only file URLs load', (value) => {
    expect(parseConnectorReference(value)).toEqual({ kind: 'invalid', reason: 'unsupported_url', value });
  });

  it.each(['file://', 'file://[broken'])('refuses the file URL %s that points at no file', (value) => {
    expect(parseConnectorReference(value)).toEqual({ kind: 'invalid', reason: 'unsupported_url', value });
  });

  it('keeps the trimmed value of a refused reference', () => {
    expect(parseConnectorReference('  connector.mjs ')).toEqual({
      kind: 'invalid',
      reason: 'not_absolute',
      value: 'connector.mjs',
    });
  });
});
