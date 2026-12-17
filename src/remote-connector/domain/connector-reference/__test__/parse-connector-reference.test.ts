import { parseConnectorReference } from '#remote-connector/domain/connector-reference/parse-connector-reference.ts';

describe('parseConnectorReference', () => {
  it.each([undefined, '', '   '])('treats %j as no connector', (value) => {
    expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'absent' });
  });

  it.each(['/opt/rdd/connector.mjs', '//host/share/connector.mjs'])('accepts the absolute path %s', (value) => {
    expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'reference', location: value, isUrl: false });
  });

  it('accepts a file URL and keeps it as a URL', () => {
    expect(parseConnectorReference('file:///opt/rdd/connector.mjs', 'linux')).toEqual({
      kind: 'reference',
      location: 'file:///opt/rdd/connector.mjs',
      isUrl: true,
    });
  });

  it('ignores the whitespace around the value', () => {
    expect(parseConnectorReference('  /opt/rdd/connector.mjs\n', 'linux')).toEqual({
      kind: 'reference',
      location: '/opt/rdd/connector.mjs',
      isUrl: false,
    });
  });

  it.each(['@vendor/connector', 'my-connector', './connector.mjs', '../connector.mjs', 'connector.mjs'])(
    'refuses %s: a module is never resolved by name or from the working directory',
    (value) => {
      expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'invalid', reason: 'not_absolute', value });
    },
  );

  it.each([
    'https://example.com/connector.mjs',
    'http://127.0.0.1/connector.mjs',
    'data:text/javascript,export{}',
    'node:fs',
  ])('refuses the URL %s: only file URLs load', (value) => {
    expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'invalid', reason: 'unsupported_url', value });
  });

  it.each(['file://', 'file://[broken'])('refuses the file URL %s that points at no file', (value) => {
    expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'invalid', reason: 'unsupported_url', value });
  });

  it('keeps the trimmed value of a refused reference', () => {
    expect(parseConnectorReference('  connector.mjs ', 'linux')).toEqual({
      kind: 'invalid',
      reason: 'not_absolute',
      value: 'connector.mjs',
    });
  });
});

describe('parseConnectorReference by platform', () => {
  it.each(['C:\\rdd\\connector.mjs', 'C:/rdd/connector.mjs', 'c:\\rdd\\connector.mjs'])(
    'accepts the drive path %s on win32',
    (value) => {
      expect(parseConnectorReference(value, 'win32')).toEqual({ kind: 'reference', location: value, isUrl: false });
    },
  );

  it.each(['C:\\rdd\\connector.mjs', 'C:/rdd/connector.mjs', '\\\\host\\share\\connector.mjs', '\\\\?\\C:\\x.mjs'])(
    'refuses %s on a POSIX platform: there it would be a name relative to the working directory',
    (value) => {
      expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'invalid', reason: 'not_absolute', value });
      expect(parseConnectorReference(value, 'darwin')).toEqual({ kind: 'invalid', reason: 'not_absolute', value });
    },
  );

  it.each(['\\\\host\\share\\connector.mjs', '//host/share/connector.mjs', '\\\\?\\C:\\x.mjs'])(
    'refuses the network path %s on win32: a module is never loaded from a share',
    (value) => {
      expect(parseConnectorReference(value, 'win32')).toEqual({ kind: 'invalid', reason: 'not_absolute', value });
    },
  );

  it.each(['\\x.mjs', 'C:rdd.mjs', 'rdd\\x.mjs'])(
    'refuses the path %s on win32 because it is not fully absolute',
    (value) => {
      expect(parseConnectorReference(value, 'win32').kind).toBe('invalid');
    },
  );

  it.each(['file://localhost/opt/rdd/connector.mjs', 'file:///opt/rdd/connector.mjs'])(
    'accepts the local file URL %s',
    (value) => {
      expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'reference', location: value, isUrl: true });
    },
  );

  it.each(['file://host/share/connector.mjs', 'file://127.0.0.1/opt/x.mjs', 'file://evil.example/x.mjs'])(
    'refuses the file URL %s that names another host',
    (value) => {
      expect(parseConnectorReference(value, 'linux')).toEqual({ kind: 'invalid', reason: 'unsupported_url', value });
    },
  );
});
